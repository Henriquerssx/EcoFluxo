// Login com Google (OAuth 2.0 / OIDC + PKCE + google_sub + confirmação de 1º vínculo externo + política fail-closed, RF01 / RNF06) sem rede nem banco.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';

const CLIENT_ID = '1234567890-ecofluxo.apps.googleusercontent.com';
const CLIENT_SECRET = 'segredo-google-oauth-teste-32-caracteres-ok';
const SESSAO_SEGREDO = 's'.repeat(64);
const SENHA_TITULAR = 'SenhaTitular2026!';

const perfis = [
  { id: 'u-gestor', full_name: 'Juliana Ribeiro', email: 'Gestor@JLL.com', role: 'facilities_coordinator', google_sub: null, google_linked_at: null },
  { id: 'u-tecnico', full_name: 'Carlos Lima', email: 'tecnico@jll.com', role: 'maintenance_technician', google_sub: null, google_linked_at: null },
  { id: 'u-gmail', full_name: 'Pedro Gmail', email: 'pedro.ecofluxo@gmail.com', role: 'facilities_coordinator', google_sub: null, google_linked_at: null },
  { id: 'u-externo', full_name: 'Maria Externa', email: 'externo@empresa.com.br', role: 'sustainability_consultant', google_sub: null, google_linked_at: null },
  { id: 'u-externo-2', full_name: 'Joao Externo', email: 'joao@parceiro.com.br', role: 'facilities_coordinator', google_sub: null, google_linked_at: null },
];
const prediosAuth = { 'u-tecnico': ['Torre Sul', 'Bancada de testes'] };
const auditados = [];
let simularColunaSubAusente = false;
let mfaHabilitadoPara = new Set();

const configMock = {
  painelUrl: 'https://ecofluxog1-wflc.vercel.app',
  sessao: { segredo: SESSAO_SEGREDO, horas: 8 },
  mfa: { chaveCripto: 'm'.repeat(64) },
  google: { clientId: CLIENT_ID, clientSecret: CLIENT_SECRET, redirectUri: '' },
  supabase: { url: 'https://test.supabase.co', chaveServico: 'service-key' },
};
const preenchido = v => !!v && !/SEU_GOOGLE_CLIENT_ID|SEU_GOOGLE_CLIENT_SECRET|TROQUE_/.test(v);

const sb = {
  from: tabela => {
    let filtro = {};
    let atualizacao = null;
    let exigeNull = null;
    const executar = async () => {
      if (tabela === 'user_mfa') {
        return { data: { enabled: mfaHabilitadoPara.has(filtro.user_id) }, error: null };
      }
      if (tabela !== 'profiles') return { data: null, error: null };
      if (simularColunaSubAusente && (filtro.google_sub !== undefined || atualizacao?.google_sub !== undefined)) {
        return { data: null, error: { code: '42703', message: 'column profiles.google_sub does not exist' } };
      }
      if (atualizacao) {
        const alvo = perfis.find(p => p.id === filtro.id);
        if (!alvo) return { data: null, error: null };
        if (exigeNull && alvo[exigeNull] !== null) return { data: null, error: null };
        if (atualizacao.google_sub && perfis.some(p => p.id !== alvo.id && p.google_sub === atualizacao.google_sub)) {
          return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint uq_profiles_google_sub' } };
        }
        Object.assign(alvo, atualizacao);
        return { data: { ...alvo }, error: null };
      }
      let encontrado = null;
      if (filtro.google_sub !== undefined) {
        encontrado = perfis.find(p => p.google_sub === filtro.google_sub) ?? null;
      } else if (filtro.ilikeEmail !== undefined) {
        const alvo = filtro.ilikeEmail.replace(/\\([%_\\])/g, '$1').toLowerCase();
        encontrado = perfis.find(p => p.email.toLowerCase() === alvo) ?? null;
      } else if (filtro.email !== undefined) {
        encontrado = perfis.find(p => p.email === filtro.email) ?? null;
      } else if (filtro.id !== undefined) {
        encontrado = perfis.find(p => p.id === filtro.id) ?? null;
      }
      return { data: encontrado ? { ...encontrado } : null, error: null };
    };
    const q = {
      select: () => q,
      update: dados => { atualizacao = dados; return q; },
      eq: (campo, valor) => { filtro[campo] = valor; return q; },
      ilike: (campo, valor) => { if (campo === 'email') filtro.ilikeEmail = valor; return q; },
      is: (campo, valor) => { if (valor === null) exigeNull = campo; return q; },
      maybeSingle: executar,
      // Consultas de revogação em audit_logs (authService): sem registros neste cenário.
      in: () => q,
      gte: () => q,
      order: () => q,
      limit: async () => ({ data: [], error: null }),
    };
    return q;
  },
  auth: {
    admin: {
      getUserById: async id => ({ data: { user: { id, app_metadata: { predios: prediosAuth[id] ?? [] } } }, error: null }),
    },
  },
};

mock.module('../config/index.js', { namedExports: { config: configMock, preenchido } });
mock.module('../database/supabase.js', { namedExports: { supabase: sb, exigirBanco: () => sb, verificar: r => { if (r.error) throw Object.assign(new Error(r.error.message), { status: 502, codigo: r.error.code }); return r.data; }, bancoAusente: [] } });
mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => { auditados.push({ req, ...e }); return Promise.resolve(); } } });
mock.module('@supabase/supabase-js', {
  namedExports: {
    createClient: () => ({
      auth: {
        signInWithPassword: async ({ email, password }) => {
          const alvo = perfis.find(p => p.email.toLowerCase() === String(email ?? '').toLowerCase());
          if (alvo && password === SENHA_TITULAR) return { data: { user: { id: alvo.id, app_metadata: { predios: prediosAuth[alvo.id] ?? [] } } }, error: null };
          return { data: {}, error: { status: 400, message: 'Invalid login credentials' } };
        },
        signOut: async () => ({}),
      },
    }),
  },
});

const auth = await import('../services/authService.js');
const google = await import('../services/googleOAuthService.js');
const { iniciarLoginGoogle, callbackLoginGoogle, confirmarVinculoGoogle } = await import('../controllers/googleOAuthController.js');
const { COOKIE_SESSAO } = await import('../models/sessao.js');

const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
const jwk = await exportJWK(publicKey);
jwk.kid = 'google-test-key';
jwk.alg = 'RS256';
jwk.use = 'sig';
const jwksTeste = createLocalJWKSet({ keys: [jwk] });

async function assinarIdTokenGoogle(claims, chave = privateKey) {
  return new SignJWT({ azp: CLIENT_ID, ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'google-test-key' })
    .setIssuer('https://accounts.google.com')
    .setAudience(CLIENT_ID)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(chave);
}

const extrairCookiePar = setCookie => String(setCookie).split(';')[0];

test('emailAutoritativoGoogle: aceita Gmail/Googlemail e Google Workspace com claim hd coincidente; recusa domínios externos sem hd ou com hd divergente', () => {
  assert.equal(google.emailAutoritativoGoogle('pedro@gmail.com'), true);
  assert.equal(google.emailAutoritativoGoogle('PEDRO@GOOGLEMAIL.COM', ''), true);
  assert.equal(google.emailAutoritativoGoogle('gestor@jll.com', 'jll.com'), true);
  assert.equal(google.emailAutoritativoGoogle('Gestor@JLL.com', 'JLL.COM'), true);
  assert.equal(google.emailAutoritativoGoogle('externo@empresa.com.br', ''), false);
  assert.equal(google.emailAutoritativoGoogle('externo@empresa.com.br'), false);
  assert.equal(google.emailAutoritativoGoogle('externo@empresa.com.br', 'outro.com.br'), false);
  assert.equal(google.emailAutoritativoGoogle('a@sub.empresa.com.br', 'empresa.com.br'), false);
  assert.equal(google.emailAutoritativoGoogle('sem-arroba', 'empresa.com.br'), false);
});

test('Google OAuth: 1º login Workspace (com hd) vincula google_sub (e-mail case-insensitive), 2º login resolve por google_sub mesmo com e-mail alterado e sem duplicar usuário', async () => {
  const { urlAutorizacao, cookie } = await google.iniciarFluxoGoogle({ volta: '/ativos', seguro: true });
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /; Secure$/);

  const url = new URL(urlAutorizacao);
  assert.equal(url.origin + url.pathname, google.GOOGLE_AUTH_URL);
  assert.equal(url.searchParams.get('client_id'), CLIENT_ID);
  assert.equal(url.searchParams.get('redirect_uri'), 'https://ecofluxog1-wflc.vercel.app/api/auth/google/callback');
  assert.equal(url.searchParams.get('scope'), 'openid email profile');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  const state = url.searchParams.get('state');
  const nonce = url.searchParams.get('nonce');
  const codeChallenge = url.searchParams.get('code_challenge');
  assert.ok(state && nonce && codeChallenge);

  let corpoTroca = null;
  const idToken1 = await assinarIdTokenGoogle({
    sub: 'google-sub-gestor-1',
    email: 'gestor@jll.com', // cadastrado como Gestor@JLL.com no banco -> testa case-insensitive!
    email_verified: true,
    hd: 'jll.com',
    name: 'Juliana Ribeiro',
    nonce,
  });
  const fetchSimulado = async (endpoint, init) => {
    assert.equal(endpoint, google.GOOGLE_TOKEN_URL);
    corpoTroca = new URLSearchParams(init.body);
    return { ok: true, status: 200, json: async () => ({ id_token: idToken1 }) };
  };

  const res1 = await google.concluirFluxoGoogle({
    query: { code: 'codigo-google-valido', state },
    cookieHeader: extrairCookiePar(cookie),
    fetchFn: fetchSimulado,
    jwks: jwksTeste,
  });

  const verifier = corpoTroca.get('code_verifier');
  assert.equal(createHash('sha256').update(verifier).digest('base64url'), codeChallenge);
  assert.equal(res1.requerConfirmacaoVinculo, false);
  assert.equal(res1.sessao.perfil, 'gestor');
  assert.equal(res1.sessao.id, 'u-gestor');
  assert.equal(res1.destinoFinal, '/ativos');
  assert.equal(res1.vinculacao, 'vinculado_primeiro_acesso');
  assert.equal(perfis[0].google_sub, 'google-sub-gestor-1');
  assert.ok(perfis[0].google_linked_at);
  assert.equal(perfis.length, 5, 'não deve duplicar usuários no banco');

  // 2º login: mesmo google_sub, mesmo se o e-mail mudar no Google Workspace (e sem precisar de hd), continua resolvendo pelo sub estável.
  const fluxo2 = await google.iniciarFluxoGoogle({ seguro: true });
  const u2 = new URL(fluxo2.urlAutorizacao);
  const idToken2 = await assinarIdTokenGoogle({
    sub: 'google-sub-gestor-1',
    email: 'juliana.nova@jll.com',
    email_verified: true,
    nonce: u2.searchParams.get('nonce'),
  });
  const res2 = await google.concluirFluxoGoogle({
    query: { code: 'cod-2', state: u2.searchParams.get('state') },
    cookieHeader: extrairCookiePar(fluxo2.cookie),
    fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idToken2 }) }),
    jwks: jwksTeste,
  });
  assert.equal(res2.sessao.id, 'u-gestor');
  assert.equal(res2.vinculacao, 'sub');
  assert.equal(perfis.length, 5);

  // Conflito: outra conta Google (sub diferente) tentando usar o e-mail já vinculado -> bloqueado (403 GOOGLE_ACCOUNT_MISMATCH).
  const fluxo3 = await google.iniciarFluxoGoogle({ seguro: true });
  const u3 = new URL(fluxo3.urlAutorizacao);
  const idTokenConflito = await assinarIdTokenGoogle({
    sub: 'google-sub-invasor',
    email: 'gestor@jll.com',
    email_verified: true,
    hd: 'jll.com',
    nonce: u3.searchParams.get('nonce'),
  });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'cod-conflito', state: u3.searchParams.get('state') },
      cookieHeader: extrairCookiePar(fluxo3.cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idTokenConflito }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 403 && e.codigo === 'GOOGLE_ACCOUNT_MISMATCH' && e.erroTela === 'conta-conflito',
  );

  // Sessão emitida pelo Google é aceita, revogada no logout e volta a funcionar no novo login.
  const lida = await auth.sessaoDoPedido({ headers: { cookie: COOKIE_SESSAO + '=' + res2.token } });
  assert.equal(lida?.id, 'u-gestor');
  auth.encerrar(lida);
  assert.equal(await auth.sessaoDoPedido({ headers: { cookie: COOKIE_SESSAO + '=' + res2.token } }), null);
});

test('Google OAuth: 1º vínculo automático permitido para @gmail.com (sem hd)', async () => {
  const { urlAutorizacao, cookie } = await google.iniciarFluxoGoogle({ seguro: true });
  const url = new URL(urlAutorizacao);
  const idToken = await assinarIdTokenGoogle({
    sub: 'google-sub-gmail-1',
    email: 'pedro.ecofluxo@gmail.com',
    email_verified: true,
    nonce: url.searchParams.get('nonce'),
  });
  const res = await google.concluirFluxoGoogle({
    query: { code: 'cod-gmail', state: url.searchParams.get('state') },
    cookieHeader: extrairCookiePar(cookie),
    fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idToken }) }),
    jwks: jwksTeste,
  });
  assert.equal(res.requerConfirmacaoVinculo, false);
  assert.equal(res.sessao.id, 'u-gmail');
  assert.equal(res.vinculacao, 'vinculado_primeiro_acesso');
  assert.equal(perfis[2].google_sub, 'google-sub-gmail-1');
});

test('Google OAuth: 1º vínculo em domínio externo sem hd (ou com hd divergente) exige confirmação com senha do titular, respeita 2FA e depois entra direto por google_sub', async () => {
  // 1) Domínio externo sem hd -> NÃO vincula google_sub nem emite sessão
  const fluxo1 = await google.iniciarFluxoGoogle({ volta: '/indicadores', seguro: true });
  const u1 = new URL(fluxo1.urlAutorizacao);
  const idTokenSemHd = await assinarIdTokenGoogle({
    sub: 'google-sub-externo-1',
    email: 'externo@empresa.com.br',
    email_verified: true,
    nonce: u1.searchParams.get('nonce'),
  });
  const pendente1 = await google.concluirFluxoGoogle({
    query: { code: 'cod-ext-1', state: u1.searchParams.get('state') },
    cookieHeader: extrairCookiePar(fluxo1.cookie),
    fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idTokenSemHd }) }),
    jwks: jwksTeste,
  });
  assert.equal(pendente1.requerConfirmacaoVinculo, true);
  assert.equal(pendente1.token, undefined, 'não pode emitir sessão antes da confirmação adicional');
  assert.equal(pendente1.vinculacao, 'confirmacao_pendente');
  assert.equal(pendente1.destinoFinal, '/indicadores');
  assert.equal(perfis[3].google_sub, null, 'não pode gravar google_sub antes da confirmação do titular');

  // 2) Domínio externo com hd divergente -> também exige confirmação
  const fluxoHdErrado = await google.iniciarFluxoGoogle({ seguro: true });
  const uHd = new URL(fluxoHdErrado.urlAutorizacao);
  const idTokenHdErrado = await assinarIdTokenGoogle({
    sub: 'google-sub-externo-1',
    email: 'externo@empresa.com.br',
    email_verified: true,
    hd: 'outro-dominio.com.br',
    nonce: uHd.searchParams.get('nonce'),
  });
  const pendenteHd = await google.concluirFluxoGoogle({
    query: { code: 'cod-ext-hd', state: uHd.searchParams.get('state') },
    cookieHeader: extrairCookiePar(fluxoHdErrado.cookie),
    fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idTokenHdErrado }) }),
    jwks: jwksTeste,
  });
  assert.equal(pendenteHd.requerConfirmacaoVinculo, true);
  assert.equal(perfis[3].google_sub, null);

  // 3) Emite cookie HttpOnly de confirmação pendente
  const { cookie: cookieVinculo } = await google.iniciarConfirmacaoVinculoGoogle({
    usuario: pendente1.usuario,
    sub: pendente1.sub,
    emailGoogle: pendente1.emailGoogle,
    destinoFinal: pendente1.destinoFinal,
    seguro: true,
  });
  assert.match(cookieVinculo, /ecofluxo_oauth_vinculo=.*Path=\/api\/auth\/google\/vincular.*HttpOnly.*SameSite=Lax.*Secure/);

  // 4) Sem cookie -> 401 INVALID_LINK_CHALLENGE
  await assert.rejects(
    google.confirmarVinculoContaGoogle({ cookieHeader: '', senha: SENHA_TITULAR }),
    e => e.status === 401 && e.codigo === 'INVALID_LINK_CHALLENGE',
  );

  // 5) Senha errada -> 401 INVALID_CREDENTIALS e google_sub continua null
  await assert.rejects(
    google.confirmarVinculoContaGoogle({ cookieHeader: extrairCookiePar(cookieVinculo), senha: 'SenhaErrada123!' }),
    e => e.status === 401 && e.codigo === 'INVALID_CREDENTIALS',
  );
  assert.equal(perfis[3].google_sub, null);

  // 6) Controller confirmarVinculoGoogle com 2FA ativo na conta: vincula google_sub mas exige 2ª etapa antes da sessão
  mfaHabilitadoPara.add('u-externo');
  auditados.length = 0;
  try {
    const resMfa = {
      headers: {},
      body: null,
      set(k, v) { this.headers[k] = v; return this; },
      setHeader(k, v) { this.headers[k] = v; return this; },
      json(payload) { this.body = payload; return this; },
    };
    let erroNext = null;
    await confirmarVinculoGoogle(
      { method: 'POST', originalUrl: '/api/auth/google/vincular', headers: { cookie: extrairCookiePar(cookieVinculo) }, body: { senha: SENHA_TITULAR }, secure: true },
      resMfa,
      err => { erroNext = err; },
    );
    assert.equal(erroNext, null);
    assert.deepEqual(resMfa.body, { requer2FA: true, usuario: { email: 'externo@empresa.com.br' } });
    const cookiesMfa = Array.isArray(resMfa.headers['Set-Cookie']) ? resMfa.headers['Set-Cookie'] : [resMfa.headers['Set-Cookie']];
    assert.ok(cookiesMfa.some(c => c.startsWith('ecofluxo_oauth_vinculo=') && c.includes('Max-Age=0')));
    assert.ok(cookiesMfa.some(c => c.startsWith('ecofluxo_mfa_pendente=')));
    assert.equal(cookiesMfa.some(c => c.startsWith('ecofluxo_sessao=')), false, 'com 2FA ativo não pode emitir ecofluxo_sessao');
    assert.equal(perfis[3].google_sub, 'google-sub-externo-1');
    assert.equal(auditados.at(-1).acao, 'LOGIN_GOOGLE_LINK');
    assert.equal(auditados.at(-1).resultado, 'MFA_REQUIRED');
  } finally {
    mfaHabilitadoPara.clear();
  }

  // 7) Próximo login Google da mesma conta (já vinculada por google_sub, mesmo sem hd) entra direto sem nova confirmação
  const fluxoPosVinculo = await google.iniciarFluxoGoogle({ seguro: true });
  const uPos = new URL(fluxoPosVinculo.urlAutorizacao);
  const idTokenPos = await assinarIdTokenGoogle({
    sub: 'google-sub-externo-1',
    email: 'externo@empresa.com.br',
    email_verified: true,
    nonce: uPos.searchParams.get('nonce'),
  });
  const resPos = await google.concluirFluxoGoogle({
    query: { code: 'cod-ext-pos', state: uPos.searchParams.get('state') },
    cookieHeader: extrairCookiePar(fluxoPosVinculo.cookie),
    fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idTokenPos }) }),
    jwks: jwksTeste,
  });
  assert.equal(resPos.requerConfirmacaoVinculo, false);
  assert.equal(resPos.vinculacao, 'sub');
  assert.equal(resPos.sessao.id, 'u-externo');

  // 8) Conta externa sem 2FA confirma vínculo via controller e recebe ecofluxo_sessao
  const { cookie: cookieVinculo2 } = await google.iniciarConfirmacaoVinculoGoogle({
    usuario: { id: 'u-externo-2', nome: 'Joao Externo', email: 'joao@parceiro.com.br', perfil: 'gestor', predios: [] },
    sub: 'google-sub-externo-2',
    emailGoogle: 'joao@parceiro.com.br',
    destinoFinal: '/ativos',
    seguro: true,
  });
  const resOk = {
    headers: {},
    body: null,
    set(k, v) { this.headers[k] = v; return this; },
    setHeader(k, v) { this.headers[k] = v; return this; },
    json(payload) { this.body = payload; return this; },
  };
  let erroNext2 = null;
  await confirmarVinculoGoogle(
    { method: 'POST', originalUrl: '/api/auth/google/vincular', headers: { cookie: extrairCookiePar(cookieVinculo2) }, body: { senha: SENHA_TITULAR }, secure: true },
    resOk,
    err => { erroNext2 = err; },
  );
  assert.equal(erroNext2, null);
  assert.equal(resOk.body.usuario.email, 'joao@parceiro.com.br');
  assert.equal(resOk.body.destinoFinal, '/ativos');
  const cookiesOk = Array.isArray(resOk.headers['Set-Cookie']) ? resOk.headers['Set-Cookie'] : [resOk.headers['Set-Cookie']];
  assert.ok(cookiesOk.some(c => c.startsWith('ecofluxo_oauth_vinculo=') && c.includes('Max-Age=0')));
  assert.ok(cookiesOk.some(c => c.startsWith('ecofluxo_sessao=') && c.includes('HttpOnly')));
  assert.equal(perfis[4].google_sub, 'google-sub-externo-2');
  assert.equal(auditados.at(-1).acao, 'LOGIN_GOOGLE_LINK');
  assert.equal(auditados.at(-1).resultado, 'SUCCESS');
});

test('Google OAuth: técnico recebe prédios de app_metadata, open redirect / rota de outro perfil são ignorados e modo legado funciona sem coluna google_sub', async () => {
  simularColunaSubAusente = true;
  try {
    const { urlAutorizacao, cookie } = await google.iniciarFluxoGoogle({ volta: '/indicadores', seguro: false });
    const url = new URL(urlAutorizacao);
    const idToken = await assinarIdTokenGoogle({
      sub: 'google-sub-2',
      email: 'tecnico@jll.com',
      email_verified: true,
      hd: 'jll.com',
      nonce: url.searchParams.get('nonce'),
    });
    const res = await google.concluirFluxoGoogle({
      query: { code: 'cod-tec', state: url.searchParams.get('state') },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idToken }) }),
      jwks: jwksTeste,
    });
    assert.equal(res.sessao.perfil, 'tecnico');
    assert.deepEqual(res.sessao.predios, ['Torre Sul', 'Bancada de testes']);
    assert.equal(res.destinoFinal, '/campo', 'técnico não pode redirecionar para /indicadores');
    assert.equal(res.vinculacao, 'email_legado');
    assert.equal(google.sanitizarVolta('https://site-externo.example'), '');
    assert.equal(google.sanitizarVolta('//site-externo.example'), '');
  } finally {
    simularColunaSubAusente = false;
  }
});

test('Google OAuth fail-closed: conta Google não pré-cadastrada em public.profiles é bloqueada (403 NO_PROFILE)', async () => {
  const { urlAutorizacao, cookie } = await google.iniciarFluxoGoogle({ seguro: true });
  const url = new URL(urlAutorizacao);
  const idToken = await assinarIdTokenGoogle({
    sub: 'google-desconhecido',
    email: 'intruso@gmail.com',
    email_verified: true,
    nonce: url.searchParams.get('nonce'),
  });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'cod-intruso', state: url.searchParams.get('state') },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: idToken }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 403 && e.codigo === 'NO_PROFILE' && e.erroTela === 'nao-autorizado' && e.dominio === 'gmail.com',
  );
  assert.equal(perfis.length, 5, 'conta não autorizada não pode ser criada no banco');
});

test('Google OAuth: bloqueia state divergente, cookie ausente, e-mail não verificado, nonce errado, azp divergente, sub ausente, assinatura forjada e erros do token endpoint', async () => {
  const { urlAutorizacao, cookie } = await google.iniciarFluxoGoogle({ seguro: false });
  const url = new URL(urlAutorizacao);
  const state = url.searchParams.get('state');
  const nonce = url.searchParams.get('nonce');

  await assert.rejects(
    google.concluirFluxoGoogle({ query: { code: 'c', state: 'outro-state' }, cookieHeader: extrairCookiePar(cookie), jwks: jwksTeste }),
    e => e.status === 400 && e.codigo === 'INVALID_STATE',
  );
  await assert.rejects(
    google.concluirFluxoGoogle({ query: { code: 'c', state }, cookieHeader: '', jwks: jwksTeste }),
    e => e.status === 400 && e.codigo === 'INVALID_STATE',
  );
  await assert.rejects(
    google.concluirFluxoGoogle({ query: { error: 'access_denied' }, cookieHeader: extrairCookiePar(cookie), jwks: jwksTeste }),
    e => e.codigo === 'OAUTH_CANCELLED' && e.erroTela === 'oauth-cancelado',
  );

  // email_verified: false recusado com erro específico
  const semVerificacao = await assinarIdTokenGoogle({ sub: 's', email: 'gestor@jll.com', email_verified: false, nonce });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: semVerificacao }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 403 && e.codigo === 'EMAIL_NOT_VERIFIED' && e.erroTela === 'email-nao-verificado',
  );

  // azp divergente recusado (OIDC Core §3.1.3.7)
  const azpErrado = await assinarIdTokenGoogle({ sub: 's', azp: 'outro-client-id.apps.googleusercontent.com', email: 'gestor@jll.com', email_verified: true, nonce });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: azpErrado }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 400 && e.codigo === 'INVALID_ID_TOKEN',
  );

  // sub ausente/vazio recusado
  const semSub = await assinarIdTokenGoogle({ sub: '', email: 'gestor@jll.com', email_verified: true, nonce });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: semSub }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 400 && e.codigo === 'INVALID_ID_TOKEN',
  );

  // nonce divergente recusado
  const nonceErrado = await assinarIdTokenGoogle({ sub: 's', email: 'gestor@jll.com', email_verified: true, nonce: 'errado' });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: nonceErrado }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 400 && e.codigo === 'INVALID_NONCE',
  );

  // assinatura com chave diferente recusada
  const outraChave = await generateKeyPair('RS256', { extractable: true });
  const forjado = await assinarIdTokenGoogle({ sub: 's', email: 'gestor@jll.com', email_verified: true, nonce }, outraChave.privateKey);
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ id_token: forjado }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 400 && e.codigo === 'INVALID_ID_TOKEN',
  );

  // erro do endpoint de token (redirect_uri_mismatch) devolve erroProvedor seguro
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: false, status: 400, json: async () => ({ error: 'redirect_uri_mismatch' }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 400 && e.codigo === 'TOKEN_EXCHANGE_FAILED' && e.erroProvedor === 'redirect_uri_mismatch',
  );

  // falha de comunicação com o Google -> 502
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => { throw new Error('ECONNRESET'); },
      jwks: jwksTeste,
    }),
    e => e.status === 502 && e.codigo === 'TOKEN_EXCHANGE_FAILED',
  );
});

test('Controller Google OAuth: callback limpa cookie, audita rota limpa (sem ?code=/?state=) e bloqueia quando sem config', async () => {
  const criarRes = () => {
    const r = { headers: {}, redirectUrl: null, redirectStatus: null };
    r.set = (k, v) => { r.headers[k] = v; return r; };
    r.setHeader = (k, v) => { r.headers[k] = v; return r; };
    r.redirect = (s, u) => { r.redirectStatus = s; r.redirectUrl = u; return r; };
    return r;
  };

  auditados.length = 0;
  const r1 = criarRes();
  await callbackLoginGoogle(
    { method: 'GET', originalUrl: '/api/auth/google/callback?error=access_denied&state=segredo-nao-logar', query: { error: 'access_denied' }, headers: {}, secure: true },
    r1,
  );
  assert.equal(r1.redirectStatus, 302);
  assert.equal(r1.redirectUrl, '/login?erro=oauth-cancelado');
  assert.match(String(r1.headers['Set-Cookie']), /Max-Age=0/);
  assert.equal(auditados.at(-1).acao, 'LOGIN_GOOGLE');
  assert.equal(auditados.at(-1).resultado, 'OAUTH_CANCELLED');
  assert.equal(auditados.at(-1).rota, 'GET /api/auth/google/callback', 'rota auditada nunca pode conter query string/state/code');

  // Sem credenciais configuradas (valor placeholder)
  configMock.google.clientId = 'SEU_GOOGLE_CLIENT_ID';
  assert.equal(google.googleConfigurado(), false);
  const r2 = criarRes();
  await iniciarLoginGoogle({ method: 'GET', originalUrl: '/api/auth/google', query: {}, headers: {}, secure: false }, r2);
  assert.equal(r2.redirectStatus, 302);
  assert.equal(r2.redirectUrl, '/login?erro=google-indisponivel');
  assert.equal(auditados.at(-1).resultado, 'OAUTH_UNAVAILABLE');
  configMock.google.clientId = CLIENT_ID;

  // Fluxo iniciarLoginGoogle configurado devolve 302 para Google + cookie HttpOnly
  const r3 = criarRes();
  await iniciarLoginGoogle({ method: 'GET', originalUrl: '/api/auth/google?volta=/alertas', query: { volta: '/alertas' }, headers: {}, secure: true }, r3);
  assert.equal(r3.redirectStatus, 302);
  assert.ok(r3.redirectUrl.startsWith(google.GOOGLE_AUTH_URL + '?'));
  assert.match(String(r3.headers['Set-Cookie']), /ecofluxo_oauth_google=.*HttpOnly.*SameSite=Lax.*Secure/);
  assert.equal(r3.headers['Cache-Control'], 'no-store');
});
