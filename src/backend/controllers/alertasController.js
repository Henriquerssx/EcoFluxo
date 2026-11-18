// GET /api/alertas: alertas gravados nos últimos 30 dias (só leitura nesta etapa).
import { montarAlertas } from '../services/alertasService.js';

export async function obterAlertas(req, res, next) {
  try {
    res.json(await montarAlertas());
  } catch (err) {
    next(err);
  }
}
