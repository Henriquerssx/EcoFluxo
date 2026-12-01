// Autenticação federada com Google (OAuth 2.0 / OIDC, RF01 / RNF06).
// - Fluxo Authorization Code + PKCE (S256) + state + nonce via redirect server-side: preserva
//   COOP: same-origin, form-action 'self' e nunca expõe tokens ao navegador (RNF06-c).
// - O estado do fluxo (state, codeVerifier, nonce, volta) fica num JWT assinado em cookie HttpOnly
//   de curta duração (5 min), sem depender de memória volátil.
// - Regra fail-closed: somente contas Google com e-mail verificado e já pré-cadastradas em
//   public.profiles (com perfil RBAC válido) recebem a sessão ecofluxo_sessao.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { SignJWT, createRemoteJWKSet, jwtVerify } from 'jose';
import { config, preenchido } from '../config/index.js';
import { exigirBanco, verificar } from '../database/supabase.js';
import { PAGINAS_DO_PERFIL, lerCookie, paginaNegada, perfilDoPapel } from '../models/sessao.js';
import { emitirSessao } from './authService.js';

export const COOKIE_OAUTH_GOOGLE = 'ecofluxo_oauth_google';
export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_URL = new URL('https://www.googleapis.com/oauth2/v3/certs');
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const OAUTH_EMISSOR = 'ecofluxo-google-oauth';
const OAUTH_TTL_S = 300; // 5 minutos para concluir o consentimento no Google

let jwksPadrao = null;
const obterJwksGoogle = () => (jwksPadrao ??= createRemoteJWKSet(GOOGLE_JWKS_URL));

const falhaOAuth = (mensagem, status, codigo, erroTela, extras = {}) =>
  Object.assign(new Error(mensagem), { status, codigo, erroTela, ...extras });

/** O login com Google está configurado com clientId e clientSecret reais? */
export const googleConfigurado = () =>
  preenchido(config.google?.clientId) && preenchido(config.google?.clientSecret);

/** URI de callback cadastrada no Google Cloud Console. */
export const redirectUriGoogle = () =>
  (config.google?.redirectUri || (config.painelUrl + '/api/auth/google/callback')).replace(/\/+$/, '');

/** Garante que o destino pós-login seja apenas caminho interno seguro (sem open redirect). */
export function sanitizarVolta(volta) {
  if (typeof volta !== 'string') return '';
  const limpo = volta.trim();
  if (!limpo || limpo.length > 200 || !limpo.startsWith('/') || limpo.startsWith('//') || limpo.includes('\\')) return '';
  return limpo;
}

/** Gera par PKCE (RFC 7636, método S256). */
export function gerarPkce() {
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  return { codeVerifier, codeChallenge };
}

/** Comparação em tempo constante para state e nonce. */
function igualSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Chave simétrica derivada no servidor para assinar o cookie temporário de estado OAuth. */
function chaveEstadoOAuth() {
  return new Uint8Array(
    createHash('sha256')
      .update('ecofluxo-oauth-state:' + (config.google?.clientSecret ?? '') + ':' + (config.sessao?.segredo ?? 'dev'))
      .digest(),
  );
}

/** Cabeçalho Set-Cookie do estado temporário do fluxo OAuth (5 min; maxAgeS = 0 apaga). */
export function cookieOAuthGoogle(valor, maxAgeS, seguro) {
  return COOKIE_OAUTH_GOOGLE + '=' + encodeURIComponent(valor)
    + '; Path=/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=' + Math.max(0, Math.floor(maxAgeS))
    + (seguro ? '; Secure' : '');
}

/**
 * Inicia o fluxo OAuth 2.0 com o Google (GET /api/auth/google).
 * Gera state, nonce e PKCE (S256) e devolve a URL de autorização e o cookie HttpOnly de estado.
 */
export async function iniciarFluxoGoogle({ volta = '', seguro = false } = {}) {
  if (!googleConfigurado()) {
    throw falhaOAuth('Login com Google não está configurado neste ambiente.', 503, 'OAUTH_UNAVAILABLE', 'google-indisponivel');
  }
  const state = randomBytes(24).toString('base64url');
  const nonce = randomBytes(24).toString('base64url');
  const { codeVerifier, codeChallenge } = gerarPkce();
  const voltaSegura = sanitizarVolta(volta);

  const tokenEstado = await new SignJWT({ state, codeVerifier, nonce, volta: voltaSegura })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(OAUTH_EMISSOR)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + OAUTH_TTL_S)
    .sign(chaveEstadoOAuth());

  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: redirectUriGoogle(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  return {
    urlAutorizacao: GOOGLE_AUTH_URL + '?' + params.toString(),
    cookie: cookieOAuthGoogle(tokenEstado, OAUTH_TTL_S, seguro),
  };
}

/** Valida assinatura RS256, emissor, público, nonce e email_verified do id_token do Google. */
export async function validarIdTokenGoogle(idToken, { clientId, nonce, jwks } = {}) {
  if (typeof idToken !== 'string' || !idToken) {
    throw falhaOAuth('Token de identidade Google ausente.', 400, 'INVALID_ID_TOKEN', 'oauth-invalido');
  }
  let payload;
  try {
    ({ payload } = await jwtVerify(idToken, jwks ?? obterJwksGoogle(), {
      issuer: GOOGLE_ISSUERS,
      audience: clientId ?? config.google.clientId,
      algorithms: ['RS256'],
    }));
  } catch {
    throw falhaOAuth('Token de identidade Google inválido ou expirado.', 400, 'INVALID_ID_TOKEN', 'oauth-invalido');
  }
  if (!igualSeguro(payload.nonce, nonce)) {
    throw falhaOAuth('Nonce do login Google não confere.', 400, 'INVALID_NONCE', 'oauth-invalido');
  }
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (payload.email_verified !== true || !email.includes('@')) {
    const dominio = email.split('@')[1]?.slice(0, 80);
    throw falhaOAuth('A conta Google precisa ter e-mail verificado.', 403, 'EMAIL_NOT_VERIFIED', 'nao-autorizado', { dominio });
  }
  return { email, sub: String(payload.sub ?? ''), nomeGoogle: String(payload.name ?? '') };
}

/** Escolhe o destino após o login: respeita `volta` se for página permitida ao perfil; senão, início do perfil. */
function destinoDoPerfil(perfil, volta) {
  const paginas = PAGINAS_DO_PERFIL[perfil] ?? ['/'];
  if (!volta) return paginas[0];
  const caminho = volta.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return paginas.includes(caminho) && !paginaNegada(perfil, caminho) ? volta : paginas[0];
}

/**
 * Conclui o callback OAuth do Google (GET /api/auth/google/callback):
 * 1) Confere state + PKCE + cookie HttpOnly;
 * 2) Troca o code no endpoint de token do Google e verifica o id_token (RS256 + nonce + email_verified);
 * 3) Consulta public.profiles pelo e-mail (regra fail-closed: recusa quem não está pré-cadastrado);
 * 4) Emite a sessão ecofluxo_sessao com o perfil RBAC e prédios do técnico.
 */
export async function concluirFluxoGoogle({ query = {}, cookieHeader = '', fetchFn = fetch, jwks } = {}) {
  if (!googleConfigurado()) {
    throw falhaOAuth('Login com Google não está configurado neste ambiente.', 503, 'OAUTH_UNAVAILABLE', 'google-indisponivel');
  }
  if (query.error) {
    const cancelado = query.error === 'access_denied';
    throw falhaOAuth(
      cancelado ? 'Login com Google cancelado.' : 'Erro retornado pelo Google.',
      400,
      cancelado ? 'OAUTH_CANCELLED' : 'OAUTH_PROVIDER_ERROR',
      cancelado ? 'oauth-cancelado' : 'oauth-falhou',
    );
  }

  const code = typeof query.code === 'string' ? query.code.trim() : '';
  const state = typeof query.state === 'string' ? query.state.trim() : '';
  const brutoEstado = lerCookie(cookieHeader, COOKIE_OAUTH_GOOGLE);
  if (!code || !state || !brutoEstado) {
    throw falhaOAuth('Estado de autenticação Google ausente ou inválido.', 400, 'INVALID_STATE', 'oauth-invalido');
  }

  let estadoSalvo;
  try {
    ({ payload: estadoSalvo } = await jwtVerify(brutoEstado, chaveEstadoOAuth(), {
      issuer: OAUTH_EMISSOR,
      algorithms: ['HS256'],
    }));
  } catch {
    throw falhaOAuth('Sessão temporária de login Google expirada.', 400, 'INVALID_STATE', 'oauth-invalido');
  }

  if (!igualSeguro(state, estadoSalvo.state) || typeof estadoSalvo.codeVerifier !== 'string') {
    throw falhaOAuth('Parâmetro state do login Google não confere.', 400, 'INVALID_STATE', 'oauth-invalido');
  }

  let respostaToken;
  try {
    respostaToken = await fetchFn(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.google.clientId,
        client_secret: config.google.clientSecret,
        redirect_uri: redirectUriGoogle(),
        grant_type: 'authorization_code',
        code_verifier: estadoSalvo.codeVerifier,
      }).toString(),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw falhaOAuth('Falha de comunicação com o Google.', 502, 'TOKEN_EXCHANGE_FAILED', 'oauth-falhou');
  }

  const dadosToken = await respostaToken.json().catch(() => ({}));
  if (!respostaToken.ok || !dadosToken?.id_token) {
    throw falhaOAuth('Não foi possível validar o código de autorização do Google.', 400, 'TOKEN_EXCHANGE_FAILED', 'oauth-falhou');
  }

  const { email } = await validarIdTokenGoogle(dadosToken.id_token, {
    clientId: config.google.clientId,
    nonce: estadoSalvo.nonce,
    jwks,
  });
  const dominio = email.split('@')[1]?.slice(0, 80);

  // Regra fail-closed: somente usuários pré-cadastrados em public.profiles com papel RBAC válido entram.
  const sb = exigirBanco();
  const perfilRow = verificar(
    await sb.from('profiles').select('id, full_name, email, role').eq('email', email).maybeSingle(),
    'Buscar perfil Google',
  );
  const perfil = perfilRow && perfilDoPapel(perfilRow.role);
  if (!perfil) {
    throw falhaOAuth(
      'Esta conta Google não está cadastrada na plataforma. Fale com o administrador.',
      403,
      'NO_PROFILE',
      'nao-autorizado',
      { dominio },
    );
  }

  let predios = [];
  if (perfil === 'tecnico' && sb.auth?.admin?.getUserById) {
    try {
      const { data } = await sb.auth.admin.getUserById(perfilRow.id);
      const lista = data?.user?.app_metadata?.predios;
      if (Array.isArray(lista)) predios = lista.filter(x => typeof x === 'string').slice(0, 50);
    } catch { /* sem prédios adicionais */ }
  }

  // Ponto de integração previsto para #206 (2FA): checar user_mfa.enabled antes de emitir ecofluxo_sessao.
  const { token, maxAgeS, sessao } = await emitirSessao({
    id: perfilRow.id,
    nome: perfilRow.full_name,
    email: perfilRow.email ?? email,
    perfil,
    predios,
  });

  return {
    token,
    maxAgeS,
    sessao,
    destinoFinal: destinoDoPerfil(perfil, typeof estadoSalvo.volta === 'string' ? estadoSalvo.volta : ''),
  };
}
