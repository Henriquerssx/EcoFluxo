// Cartão de vibração do ar-condicionado (gestão e técnico).
import { montarVibracao } from '../services/vibracaoService.js';

/** GET /api/vibracao?horas=1|6|24: leitura atual, limites e série da vibração de cada ativo de climatização. */
export async function obterVibracao(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store').json(await montarVibracao(req.usuario, req.query));
  } catch (err) {
    next(err);
  }
}
