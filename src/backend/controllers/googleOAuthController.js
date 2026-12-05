// Rotas HTTP do login federado com Google (GET /api/auth/google, GET /api/auth/google/callback e POST /api/auth/google/vincular).
import { auditar } from '../services/auditoriaService.js';
import { cookieSessao, usuarioPublico } from '../models/sessao.js';
import { emitirSessao } from '../services/authService.js';
import {
  concluirFluxoGoogle,
  confirmarVinculoContaGoogle,
  cookieOAuthGoogle,
  cookieVinculoGoogle,
  iniciarConfirmacaoVinculoGoogle,
  iniciarFluxoGoogle,
} from '../services/googleOAuthService.js';
import { iniciarDesafioMfa, mfaAtivoParaUsuario } from '../services/mfaService.js';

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
    auditar(req, { rota: 'GET /api/auth/google', acao: 'LOGIN_GOOGLE', resultado: err.codigo || 'OAUTH_ERROR' });
    return res.redirect(302, '/login?erro=' + encodeURIComponent(erroTela));
  }
}

/** GET /api/auth/google/callback: valida o retorno do Google, exige confirmação no 1º vínculo externo sem `hd` e aplica 2FA antes de emitir sessão. */
export async function callbackLoginGoogle(req, res) {
  const ehSeguro = seguro(req);
  const limparOAuth = cookieOAuthGoogle('', 0, ehSeguro);
  res.set('Cache-Control', 'no-store');
  try {
    const resultado = await concluirFluxoGoogle({
      query: req.query ?? {},
      cookieHeader: req.headers.cookie ?? '',
      emitirToken: false,
    });
    const identidade = resultado.usuario ?? resultado.sessao;
    const { destinoFinal, vinculacao } = resultado;

    if (resultado.requerConfirmacaoVinculo) {
      const { cookie: cookieVinculo } = await iniciarConfirmacaoVinculoGoogle({
        usuario: identidade,
        sub: resultado.sub,
        emailGoogle: resultado.emailGoogle,
        destinoFinal,
        seguro: ehSeguro,
      });
      res.setHeader('Set-Cookie', [limparOAuth, cookieVinculo]);
      auditar(req, {
        rota: 'GET /api/auth/google/callback',
        usuarioId: identidade.id,
        acao: 'LOGIN_GOOGLE',
        resultado: 'LINK_CONFIRMATION_REQUIRED',
        detalhes: { perfil: identidade.perfil, dominio: String(identidade.email ?? '').split('@')[1]?.slice(0, 80) || undefined },
      });
      const volta = destinoFinal && destinoFinal !== '/' ? '&volta=' + encodeURIComponent(destinoFinal) : '';
      return res.redirect(302, '/login?etapa=vincular-google' + volta);
    }

    if (await mfaAtivoParaUsuario(identidade.id)) {
      const { cookie: cookieMfa } = await iniciarDesafioMfa(identidade, { amr: 'google', seguro: ehSeguro });
      res.setHeader('Set-Cookie', [limparOAuth, cookieMfa]);
      auditar(req, {
        rota: 'GET /api/auth/google/callback',
        usuarioId: identidade.id,
        acao: 'LOGIN_GOOGLE',
        resultado: 'MFA_REQUIRED',
        detalhes: { perfil: identidade.perfil, ...(vinculacao ? { vinculacao } : {}) },
      });
      const volta = destinoFinal && destinoFinal !== '/' ? '&volta=' + encodeURIComponent(destinoFinal) : '';
      return res.redirect(302, '/login?etapa=2fa' + volta);
    }

    // Só assina e emite o JWT de sessão ecofluxo_sessao depois de passar pela confirmação de vínculo e 2FA.
    const emitida = resultado.token
      ? { token: resultado.token, maxAgeS: resultado.maxAgeS, sessao: resultado.sessao }
      : await emitirSessao(identidade);

    res.setHeader('Set-Cookie', [limparOAuth, cookieSessao(emitida.token, emitida.maxAgeS, ehSeguro)]);
    auditar(req, {
      rota: 'GET /api/auth/google/callback',
      usuarioId: emitida.sessao.id,
      acao: 'LOGIN_GOOGLE',
      resultado: 'SUCCESS',
      detalhes: { perfil: emitida.sessao.perfil, ...(vinculacao ? { vinculacao } : {}) },
    });
    return res.redirect(302, destinoFinal);
  } catch (err) {
    const erroTela = err.erroTela || (err.codigo === 'MFA_CHECK_FAILED' ? 'mfa-indisponivel' : 'oauth-falhou');
    res.setHeader('Set-Cookie', limparOAuth);
    const detalhes = {
      ...(err.dominio ? { dominio: err.dominio } : {}),
      ...(err.erroProvedor ? { erro_provedor: err.erroProvedor } : {}),
    };
    auditar(req, {
      rota: 'GET /api/auth/google/callback',
      usuarioId: err.usuarioId ?? null,
      acao: 'LOGIN_GOOGLE',
      resultado: err.codigo || 'OAUTH_ERROR',
      detalhes: Object.keys(detalhes).length ? detalhes : undefined,
    });
    return res.redirect(302, '/login?erro=' + encodeURIComponent(erroTela));
  }
}

/** POST /api/auth/google/vincular: confirma o 1º vínculo Google em domínio externo sem `hd` usando a senha atual da conta. */
export async function confirmarVinculoGoogle(req, res, next) {
  const ehSeguro = seguro(req);
  const limparVinculo = cookieVinculoGoogle('', 0, ehSeguro);
  res.set('Cache-Control', 'no-store');
  try {
    const { usuario, destinoFinal, vinculacao } = await confirmarVinculoContaGoogle({
      cookieHeader: req.headers.cookie ?? '',
      senha: req.body?.senha,
    });

    if (await mfaAtivoParaUsuario(usuario.id)) {
      const { cookie: cookieMfa } = await iniciarDesafioMfa(usuario, { amr: 'google', seguro: ehSeguro });
      res.setHeader('Set-Cookie', [limparVinculo, cookieMfa]);
      await auditar(req, {
        rota: 'POST /api/auth/google/vincular',
        usuarioId: usuario.id,
        acao: 'LOGIN_GOOGLE_LINK',
        resultado: 'MFA_REQUIRED',
        detalhes: { perfil: usuario.perfil, vinculacao },
      });
      return res.json({ requer2FA: true, usuario: { email: usuario.email } });
    }

    const emitida = await emitirSessao(usuario);
    res.setHeader('Set-Cookie', [limparVinculo, cookieSessao(emitida.token, emitida.maxAgeS, ehSeguro)]);
    await auditar(req, {
      rota: 'POST /api/auth/google/vincular',
      usuarioId: emitida.sessao.id,
      acao: 'LOGIN_GOOGLE_LINK',
      resultado: 'SUCCESS',
      detalhes: { perfil: emitida.sessao.perfil, vinculacao },
    });
    return res.json({ usuario: usuarioPublico(emitida.sessao), destinoFinal });
  } catch (err) {
    if (err.codigo === 'INVALID_LINK_CHALLENGE' || err.codigo === 'GOOGLE_ACCOUNT_MISMATCH') {
      res.setHeader('Set-Cookie', limparVinculo);
    }
    if (err.codigo) {
      await auditar(req, {
        rota: 'POST /api/auth/google/vincular',
        usuarioId: err.usuarioId ?? null,
        acao: 'LOGIN_GOOGLE_LINK',
        resultado: err.codigo,
        detalhes: err.dominio ? { dominio: err.dominio } : undefined,
      });
    }
    next(err);
  }
}
