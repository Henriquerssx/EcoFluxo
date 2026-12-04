// Login, sessão, saída e recuperação de senha (rotas /api/auth/*). Cada evento vai para a auditoria.
import { MENSAGEM_RECUPERACAO, encerrar, entrar, hashDoEmail, hashDoToken, recuperarSenha, redefinirSenha, sessaoDoPedido } from '../services/authService.js';
import { auditar } from '../services/auditoriaService.js';
import { cookieSessao, esquemaPaginaNegada, paginaNegada, usuarioPublico } from '../models/sessao.js';
import { iniciarDesafioMfa, mfaAtivoParaUsuario } from '../services/mfaService.js';

// Atrás de HTTPS, o cookie só trafega cifrado. Com trust proxy, req.secure já lê x-forwarded-proto;
// com vários proxies o cabeçalho chega como "https, http" e vale o primeiro (o do navegador).
const seguro = req => req.secure || String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https';

/** POST /api/auth/entrar */
export async function entrarNaPlataforma(req, res, next) {
  const emailHash = typeof req.body?.email === 'string' && req.body.email.trim() ? hashDoEmail(req.body.email) : undefined;
  try {
    const { token, maxAgeS, sessao } = await entrar(req.body);
    if (await mfaAtivoParaUsuario(sessao.id)) {
      const { cookie } = await iniciarDesafioMfa(sessao, { amr: 'password', seguro: seguro(req) });
      res.set('Cache-Control', 'no-store').setHeader('Set-Cookie', cookie);
      auditar(req, { usuarioId: sessao.id, acao: 'LOGIN', resultado: 'MFA_REQUIRED', detalhes: { perfil: sessao.perfil, ...(emailHash ? { email_hash: emailHash } : {}) } });
      return res.json({ requer2FA: true, usuario: { email: sessao.email } });
    }
    res.set('Cache-Control', 'no-store').setHeader('Set-Cookie', cookieSessao(token, maxAgeS, seguro(req)));
    auditar(req, { usuarioId: sessao.id, acao: 'LOGIN', resultado: 'SUCCESS', detalhes: { perfil: sessao.perfil, ...(emailHash ? { email_hash: emailHash } : {}) } });
    res.json({ usuario: usuarioPublico(sessao) });
  } catch (err) {
    // Na auditoria vai só o domínio e o hash SHA-256 do e-mail (para remontar bloqueio após reinício), nunca a senha nem o e-mail em texto plano.
    const dominio = typeof req.body?.email === 'string' ? req.body.email.split('@')[1]?.slice(0, 80) : undefined;
    const detalhes = { ...(dominio ? { dominio } : {}), ...(emailHash ? { email_hash: emailHash } : {}) };
    if (err.codigo) auditar(req, { ...(err.usuarioId ? { usuarioId: err.usuarioId } : {}), acao: 'LOGIN', resultado: err.codigo, detalhes: Object.keys(detalhes).length ? detalhes : undefined });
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
  const revogacao = encerrar(s);
  // Aguarda a gravação em public.audit_logs antes de responder (essencial em serverless/Vercel
  // para que outra instância já aquecida recuse imediatamente a sessão revogada).
  if (s) await auditar(req, { usuarioId: s.id, acao: 'LOGOUT', resultado: 'SUCCESS', detalhes: revogacao });
  res.set('Cache-Control', 'no-store').setHeader('Set-Cookie', cookieSessao('', 0, seguro(req)));
  res.status(204).end();
}

/**
 * POST /api/auth/acesso-negado: o middleware do painel avisa que barrou uma página de outro perfil.
 * O backend confere a sessão e só registra ACCESS_DENIED se a página existir e não for do perfil.
 */
export function registrarPaginaNegada(req, res) {
  const r = esquemaPaginaNegada.safeParse(req.body ?? {});
  if (r.success && paginaNegada(req.usuario.perfil, r.data.pagina)) {
    auditar(req, { usuarioId: req.usuario.id, acao: 'ACCESS_DENIED', resultado: 'HTTP_403', detalhes: { perfil: req.usuario.perfil, pagina: r.data.pagina } });
  }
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
    // Aguarda a gravação em public.audit_logs antes de responder para invalidar sessões e link_hash em todas as instâncias.
    const linkHash = typeof req.body?.token === 'string' && req.body.token ? hashDoToken(req.body.token) : undefined;
    await auditar(req, { usuarioId, acao: 'PASSWORD_RESET', resultado: 'SUCCESS', detalhes: linkHash ? { link_hash: linkHash } : undefined });
    res.json({ mensagem: 'Senha alterada. Entre com a nova senha.' });
  } catch (err) {
    if (err.codigo) auditar(req, { acao: 'PASSWORD_RESET', resultado: err.codigo });
    next(err);
  }
}
