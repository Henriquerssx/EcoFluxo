// Central de alertas do gestor(a) de facilities: a lista dos últimos 30 dias e, só para leitura, a ficha
// de cada alerta, com o histórico e o registro do técnico (correção e OS da JLL), RF09.
import { montarAlertas } from '../services/alertasService.js';
import { fichaDoAlerta } from '../services/campoService.js';

/** GET /api/alertas */
export async function obterAlertas(req, res, next) {
  try {
    res.json(await montarAlertas());
  } catch (err) {
    next(err);
  }
}

/** GET /api/alertas/:id: ficha somente leitura (todos os prédios, sem ações de atendimento). */
export async function obterDetalheAlerta(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store').json(await fichaDoAlerta(req.params.id, req.usuario, { todos: true }));
  } catch (err) {
    next(err);
  }
}
