// GET /api/visao-geral?site=<nome do edifício>: dados do painel central, lidos do banco.
import { montarVisaoGeral } from '../services/visaoGeralService.js';

export async function obterVisaoGeral(req, res, next) {
  try {
    const site = typeof req.query.site === 'string' && req.query.site.trim() ? req.query.site.trim().slice(0, 120) : 'all';
    res.json(await montarVisaoGeral(site));
  } catch (err) {
    next(err);
  }
}
