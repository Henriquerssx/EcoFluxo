// Teste de integração HTTP ponta a ponta do fluxo Google OAuth no Express real (sem rede externa):
// valida inicialização, callback, confirmação adicional no 1º vínculo externo sem `hd`,
// cookies HttpOnly/SameSite/Secure, persistência de sessão (/api/auth/sessao), acesso a rotas protegidas
// (200/401/403), logout (CSRF Origin + revogação compartilhada entre instâncias), novo login pós-logout
// e sanitização de query strings em audit_logs.route (zero vazamento de ?code= ou ?state=).
import { after, test, mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';

const CLIENT_ID = '999999999-http-ecofluxo.apps.googleusercontent.com';
const CLIENT_SECRET = 'segredo-google-http-teste-32-caracteres-ok';
const SESSAO_SEGREDO = 'h'.repeat(64);
const ORIGEM_PAINEL = 'https://ecofluxog1-wflc.vercel.app';
const SENHA_EXTERNO = 'Parceiro2026!';

const perfis = [
  { id: 'u-gestor-http', full_name: 'Laiza Gestora', email: 'laiza.gestora@sou.inteli.edu.br', role: 'facilities_coordinator', google_sub: null, google_linked_at: null },
  { id: 'u-externo-http', full_name: 'Ana Externa', email: 'ana@parceiro-externo.com.br', role: 'sustainability_consultant', google_sub: null, google_linked_at: null },
];
const auditLogsInseridos = [];

const configMock = {
  porta: 0,
  host: '127.0.0.1',
  trustProxy: 1,
  fusoHorario: 'America/Sao_Paulo',
  ciclosHeartbeat: 3,
  heartbeatPadraoS: 90,
  painelUrl: ORIGEM_PAINEL,
  origensPainel: new Set([ORIGEM_PAINEL]),
  supabase: { url: 'https://teste.supabase.co', chaveServico: 'chave-teste' },
  sessao: { segredo: SESSAO_SEGREDO, horas: 8 },
  mfa: { chaveCripto: 'k'.repeat(64) },
  google: { clientId: CLIENT_ID, clientSecret: CLIENT_SECRET, redirectUri: '' },
  gemini: { chave: '', modelo: 'gemini-3.5-flash-lite', modeloVoz: 'gemini-3.8-flash-lite-tts', voz: 'Kore', limiteDia: 200, limiteMinuto: 10 },
  mqtt: { url: '', usuario: '', senha: '', clientId: 'test', topicoBase: 'jll', prefixoPadrao: 'jll/predio-01/bancada-01' },
};
const preenchido = v => !!v && !/SEU_GOOGLE_CLIENT_ID|SEU_GOOGLE_CLIENT_SECRET|TROQUE_/.test(v);

const sb = {
  from: tabela => {
    let filtro = {};
    let filtroIn = {};
    let filtroGte = {};
    let limite = null;
    let ordemAsc = true;
    let atualizacao = null;
    let exigeNull = null;
    const executar = async () => {
      if (tabela === 'user_mfa') return { data: { enabled: false }, error: null };
      if (tabela !== 'profiles') return { data: null, error: null };
      if (atualizacao) {
        const alvo = perfis.find(p => p.id === filtro.id);
        if (!alvo || (exigeNull && alvo[exigeNull] !== null)) return { data: null, error: null };
        Object.assign(alvo, atualizacao);
        return { data: { ...alvo }, error: null };
      }
      let achado = null;
      if (filtro.google_sub !== undefined) achado = perfis.find(p => p.google_sub === filtro.google_sub) ?? null;
      else if (filtro.ilikeEmail !== undefined) {
        const alvo = filtro.ilikeEmail.replace(/\\([%_\\])/g, '$1').toLowerCase();
        achado = perfis.find(p => p.email.toLowerCase() === alvo) ?? null;
      } else if (filtro.id !== undefined) achado = perfis.find(p => p.id === filtro.id) ?? null;
      return { data: achado ? { ...achado } : null, error: null };
    };
    const listarAuditLogs = async () => {
      if (tabela !== 'audit_logs') return { data: [], error: null };
      let linhas = auditLogsInseridos.filter(l => {
        if (filtro.user_id !== undefined && l.user_id !== filtro.user_id) return false;
        if (filtro.result !== undefined && l.result !== filtro.result) return false;
        if (filtro.action !== undefined && l.action !== filtro.action) return false;
        if (filtroIn.action && !filtroIn.action.includes(l.action)) return false;
        if (filtroIn.result && !filtroIn.result.includes(l.result)) return false;
        if (filtroGte.created_at && new Date(l.created_at).getTime() < new Date(filtroGte.created_at).getTime()) return false;
        return true;
      });
      linhas.sort((a, b) => (ordemAsc ? 1 : -1) * (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
      if (limite) linhas = linhas.slice(0, limite);
      return { data: linhas, error: null };
    };
    const q = {
      select: () => q,
      update: dados => { atualizacao = dados; return q; },
      insert: linha => {
        if (tabela === 'audit_logs') auditLogsInseridos.push({ created_at: new Date().toISOString(), ...linha });
        return Promise.resolve({ error: null });
      },
      eq: (c, v) => { filtro[c] = v; return q; },
      in: (c, vs) => { filtroIn[c] = vs; return q; },
      gte: (c, v) => { filtroGte[c] = v; return q; },
      order: (_c, opts) => { ordemAsc = opts?.ascending !== false; return q; },
      limit: n => { limite = n; return q; },
      ilike: (c, v) => { if (c === 'email') filtro.ilikeEmail = v; return q; },
      is: (c, v) => { if (v === null) exigeNull = c; return q; },
      maybeSingle: executar,
      then: (ok, erro) => listarAuditLogs().then(ok, erro),
    };
    return q;
  },
  auth: { admin: { getUserById: async id => ({ data: { user: { id, app_metadata: {} } }, error: null }) } },
};

mock.module('../config/index.js', { namedExports: { config: configMock, preenchido, faltando: () => [] } });
mock.module('../database/supabase.js', { namedExports: { supabase: sb, exigirBanco: () => sb, verificar: r => r.data, bancoAusente: [] } });
mock.module('@supabase/supabase-js', {
  namedExports: {
    createClient: () => ({
      auth: {
        signInWithPassword: async ({ email, password }) => {
          const alvo = perfis.find(p => p.email.toLowerCase() === String(email ?? '').toLowerCase());
          if (alvo && password === SENHA_EXTERNO) return { data: { user: { id: alvo.id, app_metadata: {} } }, error: null };
          return { data: {}, error: { status: 400, message: 'Invalid login credentials' } };
        },
        signOut: async () => ({}),
      },
    }),
  },
});

// Par RSA de teste e interceptação de globalThis.fetch apenas para os endpoints do Google (token + JWKS).
const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
const jwk = await exportJWK(publicKey);
jwk.kid = 'google-http-key';
jwk.alg = 'RS256';
jwk.use = 'sig';

let proximoNonce = null;
let proximoUsuarioGoogle = {
  sub: 'google-sub-http-1',
  email: 'laiza.gestora@sou.inteli.edu.br',
  hd: 'sou.inteli.edu.br',
  name: 'Laiza Gestora',
};
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (url === 'https://www.googleapis.com/oauth2/v3/certs') {
    return new Response(JSON.stringify({ keys: [jwk] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (url === 'https://oauth2.googleapis.com/token') {
    const claims = {
      sub: proximoUsuarioGoogle.sub,
      azp: CLIENT_ID,
      email: proximoUsuarioGoogle.email,
      email_verified: true,
      name: proximoUsuarioGoogle.name,
      nonce: proximoNonce,
      ...(proximoUsuarioGoogle.hd ? { hd: proximoUsuarioGoogle.hd } : {}),
    };
    const idToken = await new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'google-http-key' })
      .setIssuer('https://accounts.google.com')
      .setAudience(CLIENT_ID)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(privateKey);
    return new Response(JSON.stringify({ id_token: idToken }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  return fetchOriginal(input, init);
};

after(() => { globalThis.fetch = fetchOriginal; });

const { apiRoutes } = await import('../routes/apiRoutes.js');

function iniciarServidor() {
  const app = express();
  app.set('trust proxy', 1);
  app.use('/api', apiRoutes);
  const srv = http.createServer(app);
  return new Promise(resolve => srv.listen(0, '127.0.0.1', () => {
    const { port } = srv.address();
    resolve({ srv, base: 'http://127.0.0.1:' + port });
  }));
}

function extrairSidDoCookie(parSessao) {
  const valor = decodeURIComponent(parSessao.slice(parSessao.indexOf('=') + 1));
  const payload = JSON.parse(Buffer.from(valor.split('.')[1], 'base64url').toString('utf8'));
  return payload.jti;
}

test('Fluxo HTTP completo Google OAuth Workspace (com hd): login -> sessão persistente -> rota protegida/403/401 -> logout -> novo login -> audit_logs sem code/state', async () => {
  proximoUsuarioGoogle = {
    sub: 'google-sub-http-1',
    email: 'laiza.gestora@sou.inteli.edu.br',
    hd: 'sou.inteli.edu.br',
    name: 'Laiza Gestora',
  };
  const { srv, base } = await iniciarServidor();
  try {
    // 1) Sem autenticação -> 401 em rota protegida e em /api/auth/sessao
    const semLogin = await fetchOriginal(base + '/api/visao-geral');
    assert.equal(semLogin.status, 401);
    const semSessao = await fetchOriginal(base + '/api/auth/sessao');
    assert.equal(semSessao.status, 401);

    // 2) Inicia Login com Google (simulando proxy HTTPS Vercel -> Backend)
    const inicio = await fetchOriginal(base + '/api/auth/google?volta=%2Fativos', {
      redirect: 'manual',
      headers: { 'x-forwarded-proto': 'https' },
    });
    assert.equal(inicio.status, 302);
    const urlGoogle = new URL(inicio.headers.get('location'));
    assert.equal(urlGoogle.origin, 'https://accounts.google.com');
    assert.equal(urlGoogle.searchParams.get('redirect_uri'), ORIGEM_PAINEL + '/api/auth/google/callback');
    proximoNonce = urlGoogle.searchParams.get('nonce');
    const state = urlGoogle.searchParams.get('state');
    const cookieOAuth = inicio.headers.getSetCookie().find(c => c.startsWith('ecofluxo_oauth_google='));
    assert.ok(cookieOAuth && cookieOAuth.includes('HttpOnly') && cookieOAuth.includes('SameSite=Lax') && cookieOAuth.includes('Secure'));

    // 3) Callback válido -> limpa cookie OAuth, emite ecofluxo_sessao e redireciona para /ativos
    const cb = await fetchOriginal(
      base + '/api/auth/google/callback?code=CODIGO_SECRETO_NAO_LOGAR&state=' + encodeURIComponent(state),
      {
        redirect: 'manual',
        headers: { 'x-forwarded-proto': 'https', cookie: cookieOAuth.split(';')[0] },
      },
    );
    assert.equal(cb.status, 302);
    assert.equal(cb.headers.get('location'), '/ativos');
    const setCookies = cb.headers.getSetCookie();
    assert.ok(setCookies.some(c => c.startsWith('ecofluxo_oauth_google=') && c.includes('Max-Age=0')));
    const cookieSessao = setCookies.find(c => c.startsWith('ecofluxo_sessao='));
    assert.ok(cookieSessao && cookieSessao.includes('HttpOnly') && cookieSessao.includes('SameSite=Lax') && cookieSessao.includes('Secure'));
    const parSessao = cookieSessao.split(';')[0];

    // 4) Sessão persiste ao consultar /api/auth/sessao (simula atualização da página)
    const s1 = await fetchOriginal(base + '/api/auth/sessao', { headers: { cookie: parSessao } });
    assert.equal(s1.status, 200);
    const corpoSessao = await s1.json();
    assert.equal(corpoSessao.usuario.perfil, 'gestor');
    assert.equal(corpoSessao.usuario.email, 'laiza.gestora@sou.inteli.edu.br');

    // 5) Rota do perfil (gestor) mostra googleOAuth.configurado=true em /api/saude (sem segredos) e rota de outro perfil retorna 403
    const saude = await fetchOriginal(base + '/api/saude', { headers: { cookie: parSessao } });
    assert.equal(saude.status, 200);
    const corpoSaude = await saude.json();
    assert.equal(corpoSaude.googleOAuth.configurado, true);
    assert.equal(corpoSaude.googleOAuth.redirectUri, ORIGEM_PAINEL + '/api/auth/google/callback');
    assert.equal(JSON.stringify(corpoSaude).includes(CLIENT_SECRET), false, 'client_secret nunca pode aparecer em /api/saude');

    const proibido = await fetchOriginal(base + '/api/indicadores', { headers: { cookie: parSessao } });
    assert.equal(proibido.status, 403);

    // 6) Logout com CSRF válido (Origin = PAINEL_URL) -> 204, apaga cookie e revoga o JWT antigo
    const logout = await fetchOriginal(base + '/api/auth/sair', {
      method: 'POST',
      headers: { cookie: parSessao, origin: ORIGEM_PAINEL, 'sec-fetch-site': 'same-origin', 'x-forwarded-proto': 'https' },
    });
    assert.equal(logout.status, 204);
    assert.ok(logout.headers.getSetCookie().some(c => c.startsWith('ecofluxo_sessao=') && c.includes('Max-Age=0')));

    // Mesmo reutilizando o cookie antigo após logout, o backend recusa com 401
    const posLogout = await fetchOriginal(base + '/api/auth/sessao', { headers: { cookie: parSessao } });
    assert.equal(posLogout.status, 401);

    // 7) Novo login após logout (agora recuperando pelo google_sub já vinculado, sem duplicar perfil)
    const inicio2 = await fetchOriginal(base + '/api/auth/google', {
      redirect: 'manual',
      headers: { 'x-forwarded-proto': 'https' },
    });
    const urlGoogle2 = new URL(inicio2.headers.get('location'));
    proximoNonce = urlGoogle2.searchParams.get('nonce');
    const cookieOAuth2 = inicio2.headers.getSetCookie().find(c => c.startsWith('ecofluxo_oauth_google='));
    const cb2 = await fetchOriginal(
      base + '/api/auth/google/callback?code=CODIGO_2_SECRETO&state=' + encodeURIComponent(urlGoogle2.searchParams.get('state')),
      { redirect: 'manual', headers: { 'x-forwarded-proto': 'https', cookie: cookieOAuth2.split(';')[0] } },
    );
    assert.equal(cb2.status, 302);
    assert.equal(cb2.headers.get('location'), '/');
    assert.equal(perfis.length, 2, 'nenhum usuário duplicado após novo login');
    assert.equal(perfis[0].google_sub, 'google-sub-http-1');

    // 8) Segurança dos logs: nenhum registro de audit_logs contém ?code= nem ?state= nem client_secret
    assert.ok(auditLogsInseridos.length >= 2);
    const serializado = JSON.stringify(auditLogsInseridos);
    assert.equal(serializado.includes('CODIGO_SECRETO_NAO_LOGAR'), false, 'authorization code nunca pode ir para audit_logs');
    assert.equal(serializado.includes('CODIGO_2_SECRETO'), false, 'authorization code nunca pode ir para audit_logs');
    assert.equal(serializado.includes(state), false, 'state OAuth nunca pode ir para audit_logs');
    assert.equal(serializado.includes(CLIENT_SECRET), false, 'client_secret nunca pode ir para audit_logs');
    assert.ok(auditLogsInseridos.every(l => !String(l.route).includes('?')), 'nenhuma rota em audit_logs pode conter query string');
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});

test('Fluxo HTTP Google OAuth domínio externo sem hd: exige confirmação em /api/auth/google/vincular e revogação gravada por outra instância cai imediatamente', async () => {
  proximoUsuarioGoogle = {
    sub: 'google-sub-externo-http',
    email: 'ana@parceiro-externo.com.br',
    name: 'Ana Externa',
  };
  const { srv, base } = await iniciarServidor();
  try {
    // 1) Inicia fluxo Google para conta em domínio externo sem `hd`
    const inicio = await fetchOriginal(base + '/api/auth/google?volta=%2Findicadores', {
      redirect: 'manual',
      headers: { 'x-forwarded-proto': 'https' },
    });
    assert.equal(inicio.status, 302);
    const urlGoogle = new URL(inicio.headers.get('location'));
    proximoNonce = urlGoogle.searchParams.get('nonce');
    const state = urlGoogle.searchParams.get('state');
    const cookieOAuth = inicio.headers.getSetCookie().find(c => c.startsWith('ecofluxo_oauth_google='));

    // 2) Callback NÃO grava google_sub nem emite ecofluxo_sessao; redireciona para confirmação adicional
    const cb = await fetchOriginal(
      base + '/api/auth/google/callback?code=COD_EXTERNO&state=' + encodeURIComponent(state),
      { redirect: 'manual', headers: { 'x-forwarded-proto': 'https', cookie: cookieOAuth.split(';')[0] } },
    );
    assert.equal(cb.status, 302);
    assert.equal(cb.headers.get('location'), '/login?etapa=vincular-google&volta=%2Findicadores');
    const cookiesCb = cb.headers.getSetCookie();
    assert.equal(cookiesCb.some(c => c.startsWith('ecofluxo_sessao=')), false, 'não pode emitir sessão antes da confirmação');
    const cookieVinculo = cookiesCb.find(c => c.startsWith('ecofluxo_oauth_vinculo='));
    assert.ok(cookieVinculo && cookieVinculo.includes('HttpOnly') && cookieVinculo.includes('SameSite=Lax') && cookieVinculo.includes('Secure'));
    assert.equal(perfis[1].google_sub, null);

    // 3) POST /api/auth/google/vincular sem Origin -> bloqueado por CSRF (403)
    const semOrigin = await fetchOriginal(base + '/api/auth/google/vincular', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: cookieVinculo.split(';')[0], 'x-forwarded-proto': 'https' },
      body: JSON.stringify({ senha: SENHA_EXTERNO }),
    });
    assert.equal(semOrigin.status, 403);

    // 4) Senha incorreta -> 401, sem sessão e google_sub continua null
    const senhaErrada = await fetchOriginal(base + '/api/auth/google/vincular', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: cookieVinculo.split(';')[0],
        origin: ORIGEM_PAINEL,
        'sec-fetch-site': 'same-origin',
        'x-forwarded-proto': 'https',
      },
      body: JSON.stringify({ senha: 'SenhaErrada2026!' }),
    });
    assert.equal(senhaErrada.status, 401);
    assert.equal(perfis[1].google_sub, null);

    // 5) Senha correta do titular -> grava google_sub, limpa cookie de vínculo e emite ecofluxo_sessao
    const confirmado = await fetchOriginal(base + '/api/auth/google/vincular', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: cookieVinculo.split(';')[0],
        origin: ORIGEM_PAINEL,
        'sec-fetch-site': 'same-origin',
        'x-forwarded-proto': 'https',
      },
      body: JSON.stringify({ senha: SENHA_EXTERNO }),
    });
    assert.equal(confirmado.status, 200);
    const corpoConf = await confirmado.json();
    assert.equal(corpoConf.usuario.perfil, 'consultor');
    assert.equal(corpoConf.destinoFinal, '/indicadores');
    assert.equal(perfis[1].google_sub, 'google-sub-externo-http');
    const cookiesConf = confirmado.headers.getSetCookie();
    assert.ok(cookiesConf.some(c => c.startsWith('ecofluxo_oauth_vinculo=') && c.includes('Max-Age=0')));
    const cookieSessao = cookiesConf.find(c => c.startsWith('ecofluxo_sessao='));
    assert.ok(cookieSessao);
    const parSessao = cookieSessao.split(';')[0];

    // 6) Sessão ativa antes da revogação em outra instância
    const ativa = await fetchOriginal(base + '/api/auth/sessao', { headers: { cookie: parSessao } });
    assert.equal(ativa.status, 200);

    // 7) Simula logout gravado em public.audit_logs por OUTRA instância serverless da Vercel
    auditLogsInseridos.push({
      user_id: 'u-externo-http',
      action: 'LOGOUT',
      result: 'SUCCESS',
      route: 'POST /api/auth/sair',
      details: { sessao: extrairSidDoCookie(parSessao), expira: Date.now() + 3600000 },
      created_at: new Date().toISOString(),
    });
    const aposLogoutOutraInstancia = await fetchOriginal(base + '/api/auth/sessao', { headers: { cookie: parSessao } });
    assert.equal(aposLogoutOutraInstancia.status, 401, 'instância aquecida precisa recusar sessão revogada por outra instância');

    // 8) Próximo login Google da mesma conta (já vinculada por google_sub, ainda sem hd) entra direto sem pedir senha
    const inicio2 = await fetchOriginal(base + '/api/auth/google?volta=%2Findicadores', {
      redirect: 'manual',
      headers: { 'x-forwarded-proto': 'https' },
    });
    const u2 = new URL(inicio2.headers.get('location'));
    proximoNonce = u2.searchParams.get('nonce');
    const cookieOAuth2 = inicio2.headers.getSetCookie().find(c => c.startsWith('ecofluxo_oauth_google='));
    const cb2 = await fetchOriginal(
      base + '/api/auth/google/callback?code=COD_EXTERNO_2&state=' + encodeURIComponent(u2.searchParams.get('state')),
      { redirect: 'manual', headers: { 'x-forwarded-proto': 'https', cookie: cookieOAuth2.split(';')[0] } },
    );
    assert.equal(cb2.status, 302);
    assert.equal(cb2.headers.get('location'), '/indicadores');
    assert.ok(cb2.headers.getSetCookie().some(c => c.startsWith('ecofluxo_sessao=')));
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});
