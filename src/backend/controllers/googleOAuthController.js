// Rotas HTTP do login federado com Google (GET /api/auth/google e GET /api/auth/google/callback).
import { auditar } from '../services/auditoriaService.js';
import { cookieSessao } from '../models/sessao.js';
import { concluirFluxoGoogle, cookieOAuthGoogle, iniciarFluxoGoogle } from '../services/googleOAuthService.js';

const seguro = req => req.secure || String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https';

/** GET /api/auth/google: inicia o redirect OAuth 2.0 + PKCE para o Google. */
export async function iniciarLoginGoogle(req, res) {
  const ehSeguro = seguro(req);
  res.set('Cache-Control', 'no-store');
  try {
    const { urlAutorizacao, cookie } = await iniciarFluxoGoogle({
      volta: typeof req.query?.volta === 'string' ? req.query.volta : '',
      seguro: ehSeguro,
    });
    res.setHeader('Set-Cookie', cookie);
    return res.redirect(302, urlAutorizacao);
  } catch (err) {
    const erroTela = err.erroTela || 'oauth-falhou';
    auditar(req, { acao: 'LOGIN_GOOGLE', resultado: err.codigo || 'OAUTH_ERROR' });
    return res.redirect(302, '/login?erro=' + encodeURIComponent(erroTela));
  }
}

/** GET /api/auth/google/callback: valida o retorno do Google, confere public.profiles e emite a sessão. */
export async function callbackLoginGoogle(req, res) {
  const ehSeguro = seguro(req);
  const limparOAuth = cookieOAuthGoogle('', 0, ehSeguro);
  res.set('Cache-Control', 'no-store');
  try {
    const { token, maxAgeS, sessao, destinoFinal } = await concluirFluxoGoogle({
      query: req.query ?? {},
      cookieHeader: req.headers.cookie ?? '',
    });
    res.setHeader('Set-Cookie', [limparOAuth, cookieSessao(token, maxAgeS, ehSeguro)]);
    auditar(req, {
      usuarioId: sessao.id,
      acao: 'LOGIN_GOOGLE',
      resultado: 'SUCCESS',
      detalhes: { perfil: sessao.perfil },
    });
    return res.redirect(302, destinoFinal);
  } catch (err) {
    const erroTela = err.erroTela || 'oauth-falhou';
    res.setHeader('Set-Cookie', limparOAuth);
    auditar(req, {
      acao: 'LOGIN_GOOGLE',
      resultado: err.codigo || 'OAUTH_ERROR',
      detalhes: err.dominio ? { dominio: err.dominio } : undefined,
    });
    return res.redirect(302, '/login?erro=' + encodeURIComponent(erroTela));
  }
}
