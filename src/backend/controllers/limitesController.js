// Limites de alerta e avisos para os técnicos (gestor(a) de facilities).
import { montarLimites, restaurarPadrao, salvarLimite } from '../services/limitesService.js';
import { criarAviso } from '../services/avisosService.js';

const responder = f => async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store').json(await f(req));
  } catch (err) {
    next(err);
  }
};

/** GET /api/limites */
export const obterLimites = responder(() => montarLimites());
/** PUT /api/limites/:ativoId/:medicao */
export const gravarLimite = responder(req => salvarLimite(req.usuario, req.params.ativoId, req.params.medicao, req.body, req));
/** DELETE /api/limites/:ativoId/:medicao */
export const voltarAoPadrao = responder(req => restaurarPadrao(req.usuario, req.params.ativoId, req.params.medicao, req));
/** POST /api/avisos */
export const enviarAviso = responder(req => criarAviso(req.usuario, req.body, req));
