// Rotas HTTP da Verificação em 2 Etapas (2FA / MFA): /api/auth/2fa/*
import { auditar } from '../services/auditoriaService.js';
import { cookieSessao, usuarioPublico } from '../models/sessao.js';
import {
  ativarMfa,
  cookieMfaPendente,
  desativarMfa,
  iniciarAtivacaoMfa,
  obterStatusMfa,
  verificarDesafioMfa,
} from '../services/mfaService.js';

const seguro = req => req.secure || String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https';

/** GET /api/auth/2fa/status (autenticado — todos os perfis) */
export async function obterStatus2FA(req, res, next) {
  try {
    const status = await obterStatusMfa(req.usuario.id);
    res.set('Cache-Control', 'no-store').json(status);
  } catch (err) {
    next(err);
  }
}

/** POST /api/auth/2fa/iniciar (autenticado — gera QR Code e salva segredo cifrado pendente) */
export async function iniciarAtivacao2FA(req, res, next) {
  try {
    const dados = await iniciarAtivacaoMfa({ id: req.usuario.id, email: req.usuario.email });
    res.set('Cache-Control', 'no-store').json(dados);
  } catch (err) {
    next(err);
  }
}

/** POST /api/auth/2fa/ativar (autenticado — confirma 1º código e devolve 8 códigos de recuperação 1 vez) */
export async function confirmarAtivacao2FA(req, res, next) {
  try {
    const resultado = await ativarMfa({ id: req.usuario.id, codigo: req.body?.codigo });
    auditar(req, { usuarioId: req.usuario.id, acao: 'MFA_ENABLED', resultado: 'SUCCESS', detalhes: { perfil: req.usuario.perfil } });
    res.set('Cache-Control', 'no-store').json(resultado);
  } catch (err) {
    if (err.codigo) auditar(req, { usuarioId: req.usuario.id, acao: 'MFA_ENABLED', resultado: err.codigo });
    next(err);
  }
}

/** POST /api/auth/2fa/desativar (autenticado — exige código TOTP ou senha atual) */
export async function desativar2FA(req, res, next) {
  try {
    const resultado = await desativarMfa({
      id: req.usuario.id,
      email: req.usuario.email,
      codigo: req.body?.codigo,
      senha: req.body?.senha,
    });
    auditar(req, { usuarioId: req.usuario.id, acao: 'MFA_DISABLED', resultado: 'SUCCESS', detalhes: { perfil: req.usuario.perfil } });
    res.set('Cache-Control', 'no-store').json(resultado);
  } catch (err) {
    if (err.codigo) auditar(req, { usuarioId: req.usuario.id, acao: 'MFA_DISABLED', resultado: err.codigo });
    next(err);
  }
}

/** POST /api/auth/2fa/verificar (público — protegido por cookie HttpOnly ecofluxo_mfa_pendente) */
export async function verificar2FA(req, res, next) {
  const ehSeguro = seguro(req);
  try {
    const { token, maxAgeS, sessao, metodo, codigosRestantes } = await verificarDesafioMfa({
      cookieHeader: req.headers.cookie ?? '',
      codigo: req.body?.codigo,
    });
    res.set('Cache-Control', 'no-store').setHeader('Set-Cookie', [
      cookieMfaPendente('', 0, ehSeguro),
      cookieSessao(token, maxAgeS, ehSeguro),
    ]);
    auditar(req, {
      usuarioId: sessao.id,
      acao: 'MFA_VERIFIED',
      resultado: 'SUCCESS',
      detalhes: { metodo, perfil: sessao.perfil, codigosRestantes },
    });
    res.json({ usuario: usuarioPublico(sessao), metodo, codigosRestantes });
  } catch (err) {
    if (err.codigo === 'INVALID_CHALLENGE') {
      res.setHeader('Set-Cookie', cookieMfaPendente('', 0, ehSeguro));
    }
    auditar(req, {
      usuarioId: err.usuarioId ?? null,
      acao: 'MFA_CHALLENGE_FAILED',
      resultado: err.codigo || 'MFA_ERROR',
    });
    next(err);
  }
}