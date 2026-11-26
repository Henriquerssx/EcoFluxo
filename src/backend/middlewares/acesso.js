// Controle de acesso da API (RF01 / RNF06).
// - autenticar: toda rota de dados exige sessão (401 sem ela).
// - exigirPerfil: cada rota só atende os perfis dela (403 para os outros, registrado na auditoria).
// - protegerOrigem: pedidos que alteram algo (POST, PUT, PATCH, DELETE) só são aceitos vindos do
//   próprio painel (defesa contra CSRF, junto com o cookie SameSite=Lax).
import { sessaoDoPedido } from '../services/authService.js';
import { auditar } from '../services/auditoriaService.js';

/** Exige login: coloca o usuário da sessão em req.usuario. */
export async function autenticar(req, res, next) {
  try {
    const s = await sessaoDoPedido(req);
    if (!s) return res.status(401).json({ erro: 'Sessão expirada ou inexistente. Faça login para continuar.' });
    req.usuario = s;
    next();
  } catch (err) {
    next(err);
  }
}

/** Só deixa passar os perfis informados ('gestor', 'consultor', 'tecnico'). Use depois de autenticar. */
export function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      auditar(req, { usuarioId: req.usuario?.id ?? null, acao: 'ACCESS_DENIED', resultado: 'HTTP_403', detalhes: { perfil: req.usuario?.perfil ?? null } });
      return res.status(403).json({ erro: 'Acesso negado: esta área não pertence ao seu perfil.' });
    }
    next();
  };
}

const ALTERA = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Recusa pedidos que alteram algo vindos de outro site. O navegador informa a origem em
 * Sec-Fetch-Site e Origin; clientes sem navegador (curl, testes) não mandam esses cabeçalhos.
 */
export function protegerOrigem(req, res, next) {
  if (!ALTERA.has(req.method)) return next();
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return res.status(403).json({ erro: 'Pedido recusado: origem não permitida.' });
  const origem = req.headers.origin;
  if (origem && origem !== 'null') {
    let hostOrigem = '';
    try { hostOrigem = new URL(origem).host; } catch { /* origem malformada */ }
    // Atrás do proxy do Next, o host original chega em x-forwarded-host.
    const host = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '').split(',')[0].trim();
    if (!hostOrigem || hostOrigem !== host) return res.status(403).json({ erro: 'Pedido recusado: origem não permitida.' });
  }
  next();
}
