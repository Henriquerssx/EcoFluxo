// Autenticação federada com Google (OAuth 2.0 / OIDC, RF01 / RNF06).
// - Fluxo Authorization Code + PKCE (S256) + state + nonce via redirect server-side: preserva
//   COOP: same-origin, form-action 'self' e nunca expõe tokens ao navegador (RNF06-c).
// - O estado do fluxo (state, codeVerifier, nonce, volta) fica num JWT assinado em cookie HttpOnly
//   de curta duração (5 min), sem depender de memória volátil.
// - Identificação estável pelo identificador imutável do provedor (sub do Google, OIDC Core 1.0 §5.7):
//   * Contas já vinculadas sempre resolvem primeiro por google_sub (recusando conflitos: GOOGLE_ACCOUNT_MISMATCH).
//   * No 1º vínculo (google_sub ausente), a vinculação automática só ocorre quando o Google é autoritativo
//     sobre o endereço (@gmail.com / @googlemail.com ou Google Workspace com claim `hd` igual ao domínio).
//   * Para domínios externos sem `hd`, `email_verified` pode refletir uma verificação antiga: o backend
//     NÃO cria o vínculo nem emite sessão, exigindo confirmação adicional do titular com a senha atual
//     em POST /api/auth/google/vincular (protegido por cookie HttpOnly temporário, CSRF, rate-limit e 2FA).
// - Regra fail-closed: somente contas Google já pré-cadastradas em public.profiles (com perfil RBAC válido)
//   recebem a sessão ecofluxo_sessao.
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { SignJWT, createRemoteJWKSet, jwtVerify } from 'jose';
import { config, preenchido } from '../config/index.js';
import { exigirBanco, verificar } from '../database/supabase.js';
import { PAGINAS_DO_PERFIL, lerCookie, paginaNegada, perfilDoPapel } from '../models/sessao.js';
import { emitirSessao, entrar } from './authService.js';

export const COOKIE_OAUTH_GOOGLE = 'ecofluxo_oauth_google';
export const COOKIE_VINCULO_GOOGLE = 'ecofluxo_oauth_vinculo';
export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_URL = new URL('https://www.googleapis.com/oauth2/v3/certs');
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const OAUTH_EMISSOR = 'ecofluxo-google-oauth';
const VINCULO_PUBLICO = 'ecofluxo-google-link';
const OAUTH_TTL_S = 300; // 5 minutos para concluir o consentimento ou a confirmação do 1º vínculo
const CLOCK_TOLERANCE_S = 30;
const DOMINIOS_GMAIL = new Set(['gmail.com', 'googlemail.com']);

let jwksPadrao = null;
let avisouColunaSub = false;
const obterJwksGoogle = () => (jwksPadrao ??= createRemoteJWKSet(GOOGLE_JWKS_URL));

const falhaOAuth = (mensagem, status, codigo, erroTela, extras = {}) =>
  Object.assign(new Error(mensagem), { status, codigo, erroTela, ...extras });

const escapeLike = valor => String(valor ?? '').replace(/[\%_]/g, c => '\\' + c);
const mesmoEmail = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

/**
 * Indica se o Google é autoritativo sobre o endereço de e-mail para permitir o 1º vínculo automático:
 * - @gmail.com / @googlemail.com: domínios geridos diretamente pelo Google.
 * - Google Workspace: claim `hd` assinada no id_token igual ao domínio do e-mail.
 * Demais endereços (domínio externo sem `hd`) exigem confirmação adicional do titular antes do 1º vínculo.
 */
export function emailAutoritativoGoogle(email, hd = '') {
  const dominio = String(email ?? '').trim().toLowerCase().split('@')[1] ?? '';
  if (!dominio) return false;
  if (DOMINIOS_GMAIL.has(dominio)) return true;
  const hdLimpo = String(hd ?? '').trim().toLowerCase();
  return Boolean(hdLimpo && hdLimpo === dominio);
}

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

/** Cabeçalho Set-Cookie da confirmação pendente do 1º vínculo Google (5 min; maxAgeS = 0 apaga). */
export function cookieVinculoGoogle(valor, maxAgeS, seguro) {
  return COOKIE_VINCULO_GOOGLE + '=' + encodeURIComponent(valor)
    + '; Path=/api/auth/google/vincular; HttpOnly; SameSite=Lax; Max-Age=' + Math.max(0, Math.floor(maxAgeS))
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

/** Valida assinatura RS256, emissor, público, azp, sub, expiração, nonce, email_verified e lê `hd` do id_token do Google. */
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
  const hd = typeof payload.hd === 'string' ? payload.hd.trim().toLowerCase() : '';
  return { email, sub, hd, nomeGoogle: String(payload.name ?? '') };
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

/** Grava google_sub de forma atômica (WHERE google_sub IS NULL) tratando corrida e unicidade (23505). */
async function vincularGoogleSubAtomico(sb, { perfilId, sub, dominio }) {
  if (typeof sb.from('profiles').update !== 'function') return;
  const qUpd = sb.from('profiles')
    .update({ google_sub: sub, google_linked_at: new Date().toISOString() })
    .eq('id', perfilId);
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
        { usuarioId: perfilId, dominio },
      );
    }
    if (!colunaGoogleSubAusente(resUpd.error)) {
      verificar(resUpd, 'Vincular identidade Google ao perfil');
    }
  } else if (!resUpd?.data) {
    // Condição de corrida: outro login vinculou google_sub no mesmo instante — revalida quem venceu.
    const recheck = verificar(
      await sb.from('profiles').select('id, google_sub').eq('id', perfilId).maybeSingle(),
      'Conferir vinculação Google',
    );
    if (!recheck?.google_sub || !igualSeguro(String(recheck.google_sub), sub)) {
      throw falhaOAuth(
        'Esta conta já está vinculada a outra conta Google. Fale com o administrador.',
        403,
        'GOOGLE_ACCOUNT_MISMATCH',
        'conta-conflito',
        { usuarioId: perfilId, dominio },
      );
    }
  }
}

/**
 * Resolve o usuário autorizado em public.profiles com ancoragem pelo `sub` imutável do Google:
 * 1) Busca primeiro por `google_sub = sub` (identidade estável mesmo após troca de e-mail);
 * 2) Se ainda não vinculado, localiza o perfil pré-cadastrado pelo e-mail (case-insensitive);
 * 3) Se o perfil já estiver vinculado a OUTRO `google_sub`, bloqueia (403 GOOGLE_ACCOUNT_MISMATCH);
 * 4) No 1º vínculo: vincula automaticamente apenas para endereços onde o Google é autoritativo
 *    (@gmail.com/@googlemail.com ou Google Workspace com `hd` igual ao domínio). Para endereços
 *    externos sem `hd`, exige confirmação adicional do titular antes de gravar `google_sub`.
 * 5) Política fail-closed: sem perfil pré-cadastrado válido em public.profiles -> 403 NO_PROFILE.
 */
async function resolverPerfilGoogle(sb, { sub, email, hd, dominio }) {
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
    return { perfilRow: resSub.data, perfil, vinculacao: 'sub', requerConfirmacaoVinculo: false, suportaGoogleSub: true };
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

  // 3) Proteção contra account takeover: se o e-mail já está vinculado a outro sub do Google, bloqueia.
  if (suportaGoogleSub && perfilRow.google_sub) {
    if (igualSeguro(String(perfilRow.google_sub), sub)) {
      return { perfilRow, perfil, vinculacao: 'sub', requerConfirmacaoVinculo: false, suportaGoogleSub: true };
    }
    throw falhaOAuth(
      'Esta conta já está vinculada a outra conta Google. Fale com o administrador.',
      403,
      'GOOGLE_ACCOUNT_MISMATCH',
      'conta-conflito',
      { usuarioId: perfilRow.id, dominio },
    );
  }

  // 4) Primeiro vínculo em domínio externo sem `hd` do Google Workspace:
  //    email_verified pode refletir verificação antiga -> exigir confirmação adicional do titular.
  if (!emailAutoritativoGoogle(email, hd)) {
    return {
      perfilRow,
      perfil,
      vinculacao: 'confirmacao_pendente',
      requerConfirmacaoVinculo: true,
      suportaGoogleSub,
    };
  }

  if (!suportaGoogleSub) {
    return { perfilRow, perfil, vinculacao: 'email_legado', requerConfirmacaoVinculo: false, suportaGoogleSub: false };
  }

  // 5) Primeira vinculação automática segura (Gmail ou Google Workspace com `hd` coincidente).
  await vincularGoogleSubAtomico(sb, { perfilId: perfilRow.id, sub, dominio });
  return {
    perfilRow: { ...perfilRow, google_sub: sub },
    perfil,
    vinculacao: 'vinculado_primeiro_acesso',
    requerConfirmacaoVinculo: false,
    suportaGoogleSub: true,
  };
}

/** Emite cookie HttpOnly temporário (5 min) para o titular confirmar o 1º vínculo Google com sua senha atual. */
export async function iniciarConfirmacaoVinculoGoogle({ usuario, sub, emailGoogle, destinoFinal, seguro = false }) {
  const tokenVinculo = await new SignJWT({
    purpose: 'google_link_confirm',
    googleSub: sub,
    emailGoogle,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    predios: Array.isArray(usuario.predios) ? usuario.predios : [],
    destinoFinal: destinoFinal || '/',
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(usuario.id)
    .setIssuer(OAUTH_EMISSOR)
    .setAudience(VINCULO_PUBLICO)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + OAUTH_TTL_S)
    .sign(chaveEstadoOAuth());

  return { cookie: cookieVinculoGoogle(tokenVinculo, OAUTH_TTL_S, seguro), tokenVinculo };
}

/**
 * Conclui a confirmação adicional do titular no 1º vínculo Google (POST /api/auth/google/vincular):
 * valida o cookie HttpOnly temporário, autentica o titular com a senha atual da conta EcoFluxo
 * (com proteção contra força bruta), vincula google_sub de forma atômica e devolve a identidade
 * autenticada (o controller ainda verifica 2FA antes de emitir ecofluxo_sessao).
 */
export async function confirmarVinculoContaGoogle({ cookieHeader = '', senha } = {}) {
  const bruto = lerCookie(cookieHeader, COOKIE_VINCULO_GOOGLE);
  if (!bruto) {
    throw falhaOAuth('Sessão de confirmação de vínculo expirada. Inicie o login com Google novamente.', 401, 'INVALID_LINK_CHALLENGE', 'oauth-invalido');
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(bruto, chaveEstadoOAuth(), {
      issuer: OAUTH_EMISSOR,
      audience: VINCULO_PUBLICO,
      algorithms: ['HS256'],
    }));
  } catch {
    throw falhaOAuth('Sessão de confirmação de vínculo expirada. Inicie o login com Google novamente.', 401, 'INVALID_LINK_CHALLENGE', 'oauth-invalido');
  }

  if (payload.purpose !== 'google_link_confirm' || !payload.sub || !payload.googleSub || !payload.email || !payload.perfil) {
    throw falhaOAuth('Desafio de confirmação de vínculo inválido.', 401, 'INVALID_LINK_CHALLENGE', 'oauth-invalido');
  }

  const email = String(payload.email).trim().toLowerCase();
  const dominio = email.split('@')[1]?.slice(0, 80);
  const googleSub = String(payload.googleSub);

  // Confirma a titularidade exigindo a senha atual da conta EcoFluxo (reusa validação e bloqueio de força bruta).
  let resultadoSenha;
  try {
    resultadoSenha = await entrar({ email, senha: String(senha ?? '') });
  } catch (err) {
    if (err.codigo === 'INVALID_CREDENTIALS') {
      throw falhaOAuth('Senha atual incorreta. Informe a senha da sua conta EcoFluxo para confirmar o vínculo com o Google.', 401, 'INVALID_CREDENTIALS', 'oauth-falhou', { usuarioId: String(payload.sub), dominio });
    }
    throw Object.assign(err, { usuarioId: String(payload.sub), dominio });
  }

  if (!igualSeguro(String(resultadoSenha.sessao.id), String(payload.sub))) {
    throw falhaOAuth('A conta autenticada não corresponde ao vínculo pendente.', 403, 'GOOGLE_ACCOUNT_MISMATCH', 'conta-conflito', { usuarioId: String(payload.sub), dominio });
  }

  const sb = exigirBanco();
  const resAtual = await sb.from('profiles').select('id, full_name, email, role, google_sub').eq('id', payload.sub).maybeSingle();
  let suportaGoogleSub = true;
  if (resAtual?.error) {
    if (colunaGoogleSubAusente(resAtual.error)) suportaGoogleSub = false;
    else verificar(resAtual, 'Buscar perfil para confirmar vínculo Google');
  } else if (resAtual?.data?.google_sub && !igualSeguro(String(resAtual.data.google_sub), googleSub)) {
    throw falhaOAuth(
      'Esta conta já está vinculada a outra conta Google. Fale com o administrador.',
      403,
      'GOOGLE_ACCOUNT_MISMATCH',
      'conta-conflito',
      { usuarioId: String(payload.sub), dominio },
    );
  }

  if (suportaGoogleSub) {
    await vincularGoogleSubAtomico(sb, { perfilId: String(payload.sub), sub: googleSub, dominio });
  }

  const usuario = {
    id: resultadoSenha.sessao.id,
    nome: resultadoSenha.sessao.nome,
    email: resultadoSenha.sessao.email,
    perfil: resultadoSenha.sessao.perfil,
    predios: resultadoSenha.sessao.predios,
  };
  const destinoFinal = destinoDoPerfil(usuario.perfil, typeof payload.destinoFinal === 'string' ? payload.destinoFinal : '');
  return {
    usuario,
    destinoFinal,
    vinculacao: suportaGoogleSub ? 'vinculado_apos_confirmacao' : 'confirmado_legado',
  };
}

/**
 * Conclui o callback OAuth do Google (GET /api/auth/google/callback):
 * 1) Confere state + PKCE + cookie HttpOnly;
 * 2) Troca o code no endpoint de token do Google e verifica o id_token (RS256 + azp + sub + nonce + email_verified + hd);
 * 3) Resolve o perfil autorizado em public.profiles (priorizando google_sub; no 1º acesso só vincula
 *    automaticamente quando o Google é autoritativo — Gmail ou Workspace `hd` coincidente);
 * 4) Quando o domínio for externo sem `hd`, retorna `requerConfirmacaoVinculo: true` sem emitir sessão;
 * 5) Caso contrário, opcionalmente emite a sessão ecofluxo_sessao (o controller passa emitirToken: false para checar 2FA antes).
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

  const { email, sub, hd } = await validarIdTokenGoogle(dadosToken.id_token, {
    clientId: config.google.clientId,
    nonce: estadoSalvo.nonce,
    jwks,
  });
  const dominio = email.split('@')[1]?.slice(0, 80);

  const sb = exigirBanco();
  const { perfilRow, perfil, vinculacao, requerConfirmacaoVinculo } = await resolverPerfilGoogle(sb, { sub, email, hd, dominio });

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

  if (requerConfirmacaoVinculo) {
    return {
      requerConfirmacaoVinculo: true,
      usuario,
      sub,
      emailGoogle: email,
      destinoFinal,
      vinculacao,
    };
  }

  if (!emitirToken) {
    return { requerConfirmacaoVinculo: false, usuario, destinoFinal, vinculacao };
  }

  const { token, maxAgeS, sessao } = await emitirSessao(usuario);
  return { requerConfirmacaoVinculo: false, token, maxAgeS, sessao, usuario, destinoFinal, vinculacao };
}
