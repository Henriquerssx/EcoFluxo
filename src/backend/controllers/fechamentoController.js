// Fechamento do consumo de ontem (D-1) para o gestor e o consultor(a) ESG (services/fechamentoService.js).
import { listarFechamentos } from '../services/fechamentoService.js';

/** GET /api/fechamentos?dias=7: os últimos dias fechados (1 a 90), do mais recente ao mais antigo. */
export async function obterFechamentos(req, res, next) {
  try {
    res.json(await listarFechamentos(Number(req.query.dias) || 7));
  } catch (err) {
    next(err);
  }
}
