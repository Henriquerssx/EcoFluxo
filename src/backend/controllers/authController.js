// Login, sessão, saída e recuperação de senha (rotas /api/auth/*). Cada evento vai para a auditoria.
import { MENSAGEM_RECUPERACAO, encerrar, entrar, recuperarSenha, redefinirSenha, sessaoDoPedido } from '../services/authService.js';
import { auditar } from '../services/auditoriaService.js';
import { cookieSessao, usuarioPublico } from '../models/sessao.js';

// Atrás de HTTPS (proxy com x-forwarded-proto e trust proxy), o cookie só trafega cifrado.
const seguro = req => req.secure || req.headers['x-forwarded-proto'] === 'https';

/** POST /api/auth/entrar */
export async function entrarNaPlataforma(req, res, next) {
  try {
    const { token, maxAgeS, sessao } = await entrar(req.body);
    res.set('Cache-Control', 'no-store').setHeader('Set-Cookie', cookieSessao(token, maxAgeS, seguro(req)));
    auditar(req, { usuarioId: sessao.id, acao: 'LOGIN', resultado: 'SUCCESS', detalhes: { perfil: sessao.perfil } });
    res.json({ usuario: usuarioPublico(sessao) });
  } catch (err) {
    // Na auditoria vai só o domínio do e-mail tentado, nunca a senha.
    const dominio = typeof req.body?.email === 'string' ? req.body.email.split('@')[1]?.slice(0, 80) : undefined;
    if (err.codigo) auditar(req, { acao: 'LOGIN', resultado: err.codigo, detalhes: dominio ? { dominio } : undefined });
    next(err);
  }
}

/** GET /api/auth/sessao */
export async function obterSessao(req, res) {
  const s = await sessaoDoPedido(req);
  res.set('Cache-Control', 'no-store');
  if (!s) return res.status(401).json({ erro: 'Sem sessão.' });
  res.json({ usuario: usuarioPublico(s) });
}

/** POST /api/auth/sair */
export async function sair(req, res) {
  const s = await sessaoDoPedido(req);
  encerrar(s);
  if (s) auditar(req, { usuarioId: s.id, acao: 'LOGOUT', resultado: 'SUCCESS' });
  res.setHeader('Set-Cookie', cookieSessao('', 0, seguro(req)));
  res.status(204).end();
}

/** POST /api/auth/recuperar: sempre a mesma resposta, exista o e-mail ou não. */
export async function pedirRecuperacao(req, res, next) {
  try {
    await recuperarSenha(req.body);
    auditar(req, { acao: 'PASSWORD_RESET_REQUEST', resultado: 'ACCEPTED' });
    res.status(202).json({ mensagem: MENSAGEM_RECUPERACAO });
  } catch (err) {
    next(err);
  }
}

/** POST /api/auth/redefinir: nova senha com o token do link do e-mail. */
export async function trocarSenha(req, res, next) {
  try {
    const { usuarioId } = await redefinirSenha(req.body);
    auditar(req, { usuarioId, acao: 'PASSWORD_RESET', resultado: 'SUCCESS' });
    res.json({ mensagem: 'Senha alterada. Entre com a nova senha.' });
  } catch (err) {
    if (err.codigo) auditar(req, { acao: 'PASSWORD_RESET', resultado: err.codigo });
    next(err);
  }
}
