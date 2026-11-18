// GET /api/ativos: ativos com o estado e as leituras consolidadas dos sensores de cada um.
import { montarAtivos } from '../services/ativosService.js';

export async function obterAtivos(req, res, next) {
  try {
    res.json(await montarAtivos());
  } catch (err) {
    next(err);
  }
}
