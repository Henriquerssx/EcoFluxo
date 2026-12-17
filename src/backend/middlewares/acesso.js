// Controle de acesso da API (RF01 / RNF06).
// - autenticar: toda rota de dados exige sessão (401 sem ela).
// - exigirPerfil: cada rota só atende os perfis dela (403 para os outros, registrado na auditoria).
// - protegerOrigem: pedidos que alteram algo (POST, PUT, PATCH, DELETE) só são aceitos vindos do
//   próprio painel (defesa contra CSRF, junto com o cookie SameSite=Lax).
import { prediosAtuais, sessaoDoPedido } from '../services/authService.js';
import { auditar } from '../services/auditoriaService.js';
import { config } from '../config/index.js';
import { COOKIE_SESSAO, lerCookie } from '../models/sessao.js';

/** Exige login: coloca o usuário da sessão em req.usuario. */
export async function autenticar(req, res, next) {
  try {
    const s = await sessaoDoPedido(req);
    if (!s) return res.status(401).json({ erro: 'Sessão expirada ou inexistente. Faça login para continuar.' });
    // Técnico: os prédios atuais (a gestão pode ter mudado depois do login).
    if (s.perfil === 'tecnico') s.predios = await prediosAtuais(s);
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
const COOKIES_CSRF = [COOKIE_SESSAO, 'ecofluxo_oauth_vinculo'];

/**
 * Recusa pedidos que alteram algo vindos de fora do painel. O navegador informa a origem em
 * Sec-Fetch-Site e Origin:
 * - Origin presente precisa ser uma das origens do PAINEL_URL; "null" (iframe com sandbox, arquivo
 *   local) é recusado. A comparação não usa Host nem x-forwarded-host, que o cliente pode forjar.
 * - Sec-Fetch-Site presente precisa ser same-origin.
 * - Com cookie de sessão ou vínculo OAuth, um dos dois tem de provar que o pedido saiu do painel.
 *   Clientes sem navegador e sem esses cookies (curl, testes do login) seguem sem esses cabeçalhos.
 */
export function protegerOrigem(req, res, next) {
  if (!ALTERA.has(req.method)) return next();
  const site = req.headers['sec-fetch-site'];
  const origem = req.headers.origin;
  const origemValida = typeof origem === 'string' && config.origensPainel.has(origem);
  const comSessao = COOKIES_CSRF.some(nome => !!lerCookie(req.headers.cookie, nome));
  const recusado = (origem !== undefined && !origemValida)
    || (site !== undefined && site !== 'same-origin')
    || (comSessao && site !== 'same-origin' && !origemValida);
  if (recusado) {
    auditar(req, { acao: 'CSRF_BLOCKED', resultado: 'HTTP_403', detalhes: { origem: String(origem ?? '').slice(0, 120) || null, site: site ?? null } });
    return res.status(403).json({ erro: 'Pedido recusado: origem não permitida.' });
  }
  next();
}
