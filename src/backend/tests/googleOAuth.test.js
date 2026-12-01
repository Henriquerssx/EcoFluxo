// Login com Google (OAuth 2.0 / OIDC + PKCE + política fail-closed, RF01 / RNF06) sem rede nem banco.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';

const CLIENT_ID = '1234567890-ecofluxo.apps.googleusercontent.com';
const CLIENT_SECRET = 'segredo-google-oauth-teste-32-caracteres-ok';
const SESSAO_SEGREDO = 's'.repeat(64);

const perfis = {
  'gestor@jll.com': { id: 'u-gestor', full_name: 'Juliana Ribeiro', email: 'gestor@jll.com', role: 'facilities_coordinator' },
  'tecnico@jll.com': { id: 'u-tecnico', full_name: 'Carlos Lima', email: 'tecnico@jll.com', role: 'maintenance_technician' },
};
const prediosAuth = { 'u-tecnico': ['Torre Sul', 'Bancada de testes'] };
const auditados = [];

const configMock = {
  painelUrl: 'https://ecofluxo.example.com',
  sessao: { segredo: SESSAO_SEGREDO, horas: 8 },
  google: { clientId: CLIENT_ID, clientSecret: CLIENT_SECRET, redirectUri: '' },
};
const preenchido = v => !!v && !/SEU_GOOGLE_CLIENT_ID|SEU_GOOGLE_CLIENT_SECRET|TROQUE_/.test(v);

const sb = {
  from: tabela => {
    let emailBuscado = null;
    const q = {
      select: () => q,
      eq: (campo, valor) => { if (campo === 'email') emailBuscado = valor; return q; },
      maybeSingle: async () => ({ data: tabela === 'profiles' ? (perfis[emailBuscado] ?? null) : null, error: null }),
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
mock.module('../database/supabase.js', { namedExports: { supabase: sb, exigirBanco: () => sb, verificar: r => r.data, bancoAusente: [] } });
mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => { auditados.push(e); return Promise.resolve(); } } });
mock.module('@supabase/supabase-js', { namedExports: { createClient: () => ({ auth: {} }) } });

const auth = await import('../services/authService.js');
const google = await import('../services/googleOAuthService.js');
const { iniciarLoginGoogle, callbackLoginGoogle } = await import('../controllers/googleOAuthController.js');
const { COOKIE_SESSAO, lerCookie } = await import('../models/sessao.js');

// Par RSA de teste simulando as chaves públicas (JWKS) do Google.
const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
const jwk = await exportJWK(publicKey);
jwk.kid = 'google-test-key';
jwk.alg = 'RS256';
jwk.use = 'sig';
const jwksTeste = createLocalJWKSet({ keys: [jwk] });

async function assinarIdTokenGoogle(claims, chave = privateKey) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'RS256', kid: 'google-test-key' })
    .setIssuer('https://accounts.google.com')
    .setAudience(CLIENT_ID)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(chave);
}

const extrairCookiePar = setCookie => String(setCookie).split(';')[0];

test('Google OAuth: fluxo completo com PKCE, state, nonce, email_verified e perfil pré-cadastrado', async () => {
  const { urlAutorizacao, cookie } = await google.iniciarFluxoGoogle({ volta: '/ativos', seguro: true });
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /; Secure$/);

  const url = new URL(urlAutorizacao);
  assert.equal(url.origin + url.pathname, google.GOOGLE_AUTH_URL);
  assert.equal(url.searchParams.get('client_id'), CLIENT_ID);
  assert.equal(url.searchParams.get('redirect_uri'), 'https://ecofluxo.example.com/api/auth/google/callback');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  const state = url.searchParams.get('state');
  const nonce = url.searchParams.get('nonce');
  const codeChallenge = url.searchParams.get('code_challenge');
  assert.ok(state && nonce && codeChallenge);

  let corpoTroca = null;
  const idToken = await assinarIdTokenGoogle({
    sub: 'google-sub-1',
    email: 'Gestor@JLL.com',
    email_verified: true,
    name: 'Juliana Ribeiro',
    nonce,
  });
  const fetchSimulado = async (endpoint, init) => {
    assert.equal(endpoint, google.GOOGLE_TOKEN_URL);
    corpoTroca = new URLSearchParams(init.body);
    return { ok: true, json: async () => ({ id_token: idToken }) };
  };

  const res = await google.concluirFluxoGoogle({
    query: { code: 'codigo-google-valido', state },
    cookieHeader: extrairCookiePar(cookie),
    fetchFn: fetchSimulado,
    jwks: jwksTeste,
  });

  // Confirma que o code_verifier enviado corresponde ao code_challenge (S256) da etapa 1.
  const verifier = corpoTroca.get('code_verifier');
  assert.equal(createHash('sha256').update(verifier).digest('base64url'), codeChallenge);
  assert.equal(res.sessao.perfil, 'gestor');
  assert.equal(res.sessao.id, 'u-gestor');
  assert.equal(res.destinoFinal, '/ativos');

  // O cookie emitido pela entrada com Google é aceito por authService.sessaoDoPedido().
  const lida = await auth.sessaoDoPedido({ headers: { cookie: COOKIE_SESSAO + '=' + res.token } });
  assert.equal(lida?.id, 'u-gestor');
  assert.equal(lida?.perfil, 'gestor');
});

test('Google OAuth: técnico recebe prédios de app_metadata e open redirect / rota de outro perfil são ignorados', async () => {
  const { urlAutorizacao, cookie } = await google.iniciarFluxoGoogle({ volta: '/indicadores', seguro: false });
  const url = new URL(urlAutorizacao);
  const idToken = await assinarIdTokenGoogle({
    sub: 'google-sub-2',
    email: 'tecnico@jll.com',
    email_verified: true,
    nonce: url.searchParams.get('nonce'),
  });
  const res = await google.concluirFluxoGoogle({
    query: { code: 'cod-tec', state: url.searchParams.get('state') },
    cookieHeader: extrairCookiePar(cookie),
    fetchFn: async () => ({ ok: true, json: async () => ({ id_token: idToken }) }),
    jwks: jwksTeste,
  });
  assert.equal(res.sessao.perfil, 'tecnico');
  assert.deepEqual(res.sessao.predios, ['Torre Sul', 'Bancada de testes']);
  assert.equal(res.destinoFinal, '/campo', 'técnico não pode redirecionar para /indicadores');
  assert.equal(google.sanitizarVolta('https://site-externo.example'), '');
  assert.equal(google.sanitizarVolta('//site-externo.example'), '');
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
      fetchFn: async () => ({ ok: true, json: async () => ({ id_token: idToken }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 403 && e.codigo === 'NO_PROFILE' && e.erroTela === 'nao-autorizado' && e.dominio === 'gmail.com',
  );
});

test('Google OAuth: bloqueia state divergente, cookie ausente, e-mail não verificado, nonce errado e assinatura forjada', async () => {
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

  // email_verified: false recusado
  const semVerificacao = await assinarIdTokenGoogle({ sub: 's', email: 'gestor@jll.com', email_verified: false, nonce });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, json: async () => ({ id_token: semVerificacao }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 403 && e.codigo === 'EMAIL_NOT_VERIFIED',
  );

  // nonce divergente recusado
  const nonceErrado = await assinarIdTokenGoogle({ sub: 's', email: 'gestor@jll.com', email_verified: true, nonce: 'errado' });
  await assert.rejects(
    google.concluirFluxoGoogle({
      query: { code: 'c', state },
      cookieHeader: extrairCookiePar(cookie),
      fetchFn: async () => ({ ok: true, json: async () => ({ id_token: nonceErrado }) }),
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
      fetchFn: async () => ({ ok: true, json: async () => ({ id_token: forjado }) }),
      jwks: jwksTeste,
    }),
    e => e.status === 400 && e.codigo === 'INVALID_ID_TOKEN',
  );
});

test('Controller Google OAuth: callback inválido limpa cookie, audita LOGIN_GOOGLE e redireciona ao /login; sem config redireciona indisponível', async () => {
  const criarRes = () => {
    const r = { headers: {}, redirectUrl: null, redirectStatus: null };
    r.set = (k, v) => { r.headers[k] = v; return r; };
    r.setHeader = (k, v) => { r.headers[k] = v; return r; };
    r.redirect = (s, u) => { r.redirectStatus = s; r.redirectUrl = u; return r; };
    return r;
  };

  auditados.length = 0;
  const r1 = criarRes();
  await callbackLoginGoogle({ query: { error: 'access_denied' }, headers: {}, secure: true }, r1);
  assert.equal(r1.redirectStatus, 302);
  assert.equal(r1.redirectUrl, '/login?erro=oauth-cancelado');
  assert.match(String(r1.headers['Set-Cookie']), /Max-Age=0/);
  assert.equal(auditados.at(-1).acao, 'LOGIN_GOOGLE');
  assert.equal(auditados.at(-1).resultado, 'OAUTH_CANCELLED');

  // Sem credenciais configuradas (valor placeholder)
  configMock.google.clientId = 'SEU_GOOGLE_CLIENT_ID';
  assert.equal(google.googleConfigurado(), false);
  const r2 = criarRes();
  await iniciarLoginGoogle({ query: {}, headers: {}, secure: false }, r2);
  assert.equal(r2.redirectStatus, 302);
  assert.equal(r2.redirectUrl, '/login?erro=google-indisponivel');
  assert.equal(auditados.at(-1).resultado, 'OAUTH_UNAVAILABLE');
  configMock.google.clientId = CLIENT_ID;

  // Fluxo iniciarLoginGoogle configurado devolve 302 para Google + cookie HttpOnly
  const r3 = criarRes();
  await iniciarLoginGoogle({ query: { volta: '/alertas' }, headers: {}, secure: true }, r3);
  assert.equal(r3.redirectStatus, 302);
  assert.ok(r3.redirectUrl.startsWith(google.GOOGLE_AUTH_URL + '?'));
  assert.match(String(r3.headers['Set-Cookie']), /ecofluxo_oauth_google=.*HttpOnly.*SameSite=Lax.*Secure/);
  assert.equal(r3.headers['Cache-Control'], 'no-store');
});
