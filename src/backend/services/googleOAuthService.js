// Autenticação federada com Google (OAuth 2.0 / OIDC, RF01 / RNF06).
// - Fluxo Authorization Code + PKCE (S256) + state + nonce via redirect server-side: preserva
//   COOP: same-origin, form-action 'self' e nunca expõe tokens ao navegador (RNF06-c).
// - O estado do fluxo (state, codeVerifier, nonce, volta) fica num JWT assinado em cookie HttpOnly
//   de curta duração (5 min), sem depender de memória volátil.
// - Identificação estável pelo identificador imutável do provedor (sub do Google, OIDC Core 1.0 §5.7):
//   no 1º login de uma conta pré-cadastrada em public.profiles com e-mail verificado (email_verified=true),
//   o backend vincula google_sub ao perfil; nos logins seguintes, busca primeiro por google_sub e recusa
//   qualquer conflito de identidade (GOOGLE_ACCOUNT_MISMATCH).
// - Regra fail-closed: somente contas Google com e-mail verificado e já pré-cadastradas em
//   public.profiles (com perfil RBAC válido) recebem a sessão ecofluxo_sessao.
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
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
const CLOCK_TOLERANCE_S = 30;

let jwksPadrao = null;
let avisouColunaSub = false;
const obterJwksGoogle = () => (jwksPadrao ??= createRemoteJWKSet(GOOGLE_JWKS_URL));

const falhaOAuth = (mensagem, status, codigo, erroTela, extras = {}) =>
  Object.assign(new Error(mensagem), { status, codigo, erroTela, ...extras });

const escapeLike = valor => String(valor ?? '').replace(/[\\%_]/g, c => '\\' + c);
const mesmoEmail = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

/** Sanitiza o código de erro não sensível devolvido pelo endpoint OAuth do Google (ex.: redirect_uri_mismatch). */
function sanitizarCodigoErroProvedor(valor) {
  const s = typeof valor === 'string' ? valor.trim() : '';
  return /^[a-z0-9_.-]{1,64}$/i.test(s) ? s : null;
}

/** URI de callback cadastrada no Google Cloud Console. */
export function redirectUriGoogle() {
  return (config.google?.redirectUri || (config.painelUrl + '/api/auth/google/callback')).trim().replace(/\/+$/, '');
}

/** Valida se a URI de callback configurada é HTTP/HTTPS válida. */
export function redirectUriGoogleValida(uri = redirectUriGoogle()) {
  try {
    const u = new URL(uri);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.pathname.endsWith('/api/auth/google/callback');
  } catch {
    return false;
  }
}

/** O login com Google está configurado com clientId, clientSecret e redirect_uri válidos? */
export const googleConfigurado = () =>
  preenchido(config.google?.clientId) && preenchido(config.google?.clientSecret) && redirectUriGoogleValida();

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

/** Comparação em tempo constante para state, nonce e sub. */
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
    .setAudience(OAUTH_EMISSOR)
    .setJti(randomUUID())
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

/** Valida assinatura RS256, emissor, público, azp, sub, expiração, nonce e email_verified do id_token do Google. */
export async function validarIdTokenGoogle(idToken, { clientId, nonce, jwks } = {}) {
  if (typeof idToken !== 'string' || !idToken) {
    throw falhaOAuth('Token de identidade Google ausente.', 400, 'INVALID_ID_TOKEN', 'oauth-invalido');
  }
  const alvoClientId = clientId ?? config.google.clientId;
  let payload;
  try {
    ({ payload } = await jwtVerify(idToken, jwks ?? obterJwksGoogle(), {
      issuer: GOOGLE_ISSUERS,
      audience: alvoClientId,
      algorithms: ['RS256'],
      clockTolerance: CLOCK_TOLERANCE_S,
    }));
  } catch {
    throw falhaOAuth('Token de identidade Google inválido ou expirado.', 400, 'INVALID_ID_TOKEN', 'oauth-invalido');
  }
  // OIDC Core 1.0 §3.1.3.7: se azp vier presente (ou aud for lista), azp precisa coincidir com o client_id.
  if (payload.azp !== undefined && !igualSeguro(String(payload.azp), alvoClientId)) {
    throw falhaOAuth('Authorized party (azp) do token Google não confere.', 400, 'INVALID_ID_TOKEN', 'oauth-invalido');
  }
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  if (!sub || sub.length > 255) {
    throw falhaOAuth('Identificador de usuário (sub) ausente no token Google.', 400, 'INVALID_ID_TOKEN', 'oauth-invalido');
  }
  if (!igualSeguro(payload.nonce, nonce)) {
    throw falhaOAuth('Nonce do login Google não confere.', 400, 'INVALID_NONCE', 'oauth-invalido');
  }
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (payload.email_verified !== true || !email.includes('@')) {
    const dominio = email.split('@')[1]?.slice(0, 80);
    throw falhaOAuth('A conta Google precisa ter e-mail verificado.', 403, 'EMAIL_NOT_VERIFIED', 'email-nao-verificado', { dominio });
  }
  return { email, sub, nomeGoogle: String(payload.name ?? '') };
}

/** Escolhe o destino após o login: respeita `volta` se for página permitida ao perfil; senão, início do perfil. */
function destinoDoPerfil(perfil, volta) {
  const paginas = PAGINAS_DO_PERFIL[perfil] ?? ['/'];
  if (!volta) return paginas[0];
  const caminho = volta.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return paginas.includes(caminho) && !paginaNegada(perfil, caminho) ? volta : paginas[0];
}

const colunaGoogleSubAusente = error =>
  (error?.code === '42703' || error?.code === 'PGRST204') && /google_sub|google_linked_at/i.test(String(error?.message ?? ''));

async function buscarPerfilPorEmail(sb, email, colunas) {
  const q = sb.from('profiles').select(colunas);
  const res = typeof q.ilike === 'function'
    ? await q.ilike('email', escapeLike(email)).maybeSingle()
    : await q.eq('email', email).maybeSingle();
  if (res?.error) return res;
  if (res?.data && !mesmoEmail(res.data.email, email)) return { data: null, error: null };
  return res;
}

/**
 * Resolve o usuário autorizado em public.profiles com ancoragem pelo `sub` imutável do Google:
 * 1) Busca primeiro por `google_sub = sub` (identidade estável mesmo após troca de e-mail);
 * 2) Se ainda não vinculado, localiza o perfil pré-cadastrado pelo e-mail (case-insensitive) e vincula
 *    `google_sub` de forma atômica (somente porque `email_verified === true` já foi verificado);
 * 3) Se o perfil encontrado pelo e-mail já estiver vinculado a OUTRO `google_sub`, bloqueia (403);
 * 4) Política fail-closed: sem perfil pré-cadastrado válido em public.profiles -> 403 NO_PROFILE.
 */
async function resolverPerfilGoogle(sb, { sub, email, dominio }) {
  // 1) Tentativa prioritária pelo identificador imutável do Google (google_sub).
  const resSub = await sb.from('profiles').select('id, full_name, email, role, google_sub').eq('google_sub', sub).maybeSingle();
  let suportaGoogleSub = true;

  if (resSub?.error) {
    if (colunaGoogleSubAusente(resSub.error)) {
      suportaGoogleSub = false;
      if (!avisouColunaSub) {
        avisouColunaSub = true;
        console.warn('[google-oauth] coluna google_sub ausente em public.profiles; execute database/migracao-google-oauth.sql para vincular contas pelo sub imutável do Google.');
      }
    } else {
      verificar(resSub, 'Buscar perfil Google por sub');
    }
  } else if (resSub?.data) {
    const perfil = perfilDoPapel(resSub.data.role);
    if (!perfil) {
      throw falhaOAuth('Esta conta Google não tem um perfil de acesso válido na plataforma. Fale com o administrador.', 403, 'NO_PROFILE', 'nao-autorizado', { dominio });
    }
    return { perfilRow: resSub.data, perfil, vinculacao: 'sub' };
  }

  // 2) Busca pelo e-mail verificado (case-insensitive) para primeira vinculação ou modo legado.
  const colunas = suportaGoogleSub ? 'id, full_name, email, role, google_sub' : 'id, full_name, email, role';
  const perfilRow = verificar(await buscarPerfilPorEmail(sb, email, colunas), 'Buscar perfil Google');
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

  if (!suportaGoogleSub) {
    return { perfilRow, perfil, vinculacao: 'email_legado' };
  }

  // 3) Proteção contra account takeover: se o e-mail já está vinculado a outro sub do Google, bloqueia.
  if (perfilRow.google_sub) {
    if (igualSeguro(String(perfilRow.google_sub), sub)) {
      return { perfilRow, perfil, vinculacao: 'sub' };
    }
    throw falhaOAuth(
      'Esta conta já está vinculada a outra conta Google. Fale com o administrador.',
      403,
      'GOOGLE_ACCOUNT_MISMATCH',
      'conta-conflito',
      { usuarioId: perfilRow.id, dominio },
    );
  }

  // 4) Primeira vinculação segura (somente após email_verified === true), de forma atômica.
  if (typeof sb.from('profiles').update === 'function') {
    const qUpd = sb.from('profiles')
      .update({ google_sub: sub, google_linked_at: new Date().toISOString() })
      .eq('id', perfilRow.id);
    const resUpd = typeof qUpd.is === 'function'
      ? await qUpd.is('google_sub', null).select('id, google_sub').maybeSingle()
      : await qUpd.select('id, google_sub').maybeSingle();

    if (resUpd?.error) {
      if (resUpd.error.code === '23505') {
        throw falhaOAuth(
          'Esta conta Google já está vinculada a outro perfil na plataforma. Fale com o administrador.',
          403,
          'GOOGLE_ACCOUNT_MISMATCH',
          'conta-conflito',
          { usuarioId: perfilRow.id, dominio },
        );
      }
      if (!colunaGoogleSubAusente(resUpd.error)) {
        verificar(resUpd, 'Vincular identidade Google ao perfil');
      }
    } else if (!resUpd?.data) {
      // Condição de corrida: outro login vinculou google_sub no mesmo instante — revalida quem venceu.
      const recheck = verificar(
        await sb.from('profiles').select('id, google_sub').eq('id', perfilRow.id).maybeSingle(),
        'Conferir vinculação Google',
      );
      if (!recheck?.google_sub || !igualSeguro(String(recheck.google_sub), sub)) {
        throw falhaOAuth(
          'Esta conta já está vinculada a outra conta Google. Fale com o administrador.',
          403,
          'GOOGLE_ACCOUNT_MISMATCH',
          'conta-conflito',
          { usuarioId: perfilRow.id, dominio },
        );
      }
    }
  }

  return { perfilRow: { ...perfilRow, google_sub: sub }, perfil, vinculacao: 'vinculado_primeiro_acesso' };
}

/**
 * Conclui o callback OAuth do Google (GET /api/auth/google/callback):
 * 1) Confere state + PKCE + cookie HttpOnly;
 * 2) Troca o code no endpoint de token do Google e verifica o id_token (RS256 + azp + sub + nonce + email_verified);
 * 3) Resolve o perfil autorizado em public.profiles (priorizando google_sub e vinculando no 1º acesso);
 * 4) Opcionalmente emite a sessão ecofluxo_sessao (o controller passa emitirToken: false para checar 2FA antes).
 */
export async function concluirFluxoGoogle({ query = {}, cookieHeader = '', fetchFn = fetch, jwks, emitirToken = true } = {}) {
  if (!googleConfigurado()) {
    throw falhaOAuth('Login com Google não está configurado neste ambiente.', 503, 'OAUTH_UNAVAILABLE', 'google-indisponivel');
  }
  if (query.error) {
    const erroProvedor = sanitizarCodigoErroProvedor(query.error);
    const cancelado = erroProvedor === 'access_denied';
    throw falhaOAuth(
      cancelado ? 'Login com Google cancelado.' : 'Erro retornado pelo Google.',
      400,
      cancelado ? 'OAUTH_CANCELLED' : 'OAUTH_PROVIDER_ERROR',
      cancelado ? 'oauth-cancelado' : 'oauth-falhou',
      erroProvedor && !cancelado ? { erroProvedor } : {},
    );
  }

  const code = typeof query.code === 'string' ? query.code.trim() : '';
  const state = typeof query.state === 'string' ? query.state.trim() : '';
  const brutoEstado = lerCookie(cookieHeader, COOKIE_OAUTH_GOOGLE);
  if (!code || !state || !brutoEstado) {
    if (code && state && !brutoEstado) {
      console.warn('[google-oauth] callback recebido sem cookie ' + COOKIE_OAUTH_GOOGLE + '; verifique se a URL aberta no navegador coincide com PAINEL_URL/GOOGLE_REDIRECT_URI.');
    }
    throw falhaOAuth('Estado de autenticação Google ausente ou inválido.', 400, 'INVALID_STATE', 'oauth-invalido');
  }

  let estadoSalvo;
  try {
    ({ payload: estadoSalvo } = await jwtVerify(brutoEstado, chaveEstadoOAuth(), {
      issuer: OAUTH_EMISSOR,
      audience: OAUTH_EMISSOR,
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
    const erroProvedor = sanitizarCodigoErroProvedor(dadosToken?.error);
    console.warn('[google-oauth] falha na troca de código (HTTP ' + respostaToken.status + (erroProvedor ? ', erro=' + erroProvedor : '') + ')');
    throw falhaOAuth(
      'Não foi possível validar o código de autorização do Google.',
      400,
      'TOKEN_EXCHANGE_FAILED',
      'oauth-falhou',
      erroProvedor ? { erroProvedor } : {},
    );
  }

  const { email, sub } = await validarIdTokenGoogle(dadosToken.id_token, {
    clientId: config.google.clientId,
    nonce: estadoSalvo.nonce,
    jwks,
  });
  const dominio = email.split('@')[1]?.slice(0, 80);

  const sb = exigirBanco();
  const { perfilRow, perfil, vinculacao } = await resolverPerfilGoogle(sb, { sub, email, dominio });

  let predios = [];
  if (perfil === 'tecnico' && sb.auth?.admin?.getUserById) {
    try {
      const { data } = await sb.auth.admin.getUserById(perfilRow.id);
      const lista = data?.user?.app_metadata?.predios;
      if (Array.isArray(lista)) predios = lista.filter(x => typeof x === 'string').slice(0, 50);
    } catch { /* sem prédios adicionais */ }
  }

  const usuario = {
    id: perfilRow.id,
    nome: perfilRow.full_name,
    email: perfilRow.email ?? email,
    perfil,
    predios,
  };
  const destinoFinal = destinoDoPerfil(perfil, typeof estadoSalvo.volta === 'string' ? estadoSalvo.volta : '');

  if (!emitirToken) {
    return { usuario, destinoFinal, vinculacao };
  }

  const { token, maxAgeS, sessao } = await emitirSessao(usuario);
  return { token, maxAgeS, sessao, usuario, destinoFinal, vinculacao };
}
