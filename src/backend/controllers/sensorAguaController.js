// Sensores de água (#218): qual sensor mede cada dispositivo (YF-S201 invasivo ou TUF-2000M
// ultrassônico) e a resposta da gestão quando a plataforma não reconhece o sensor.
import { consolidadoAgua, definirSensor, situacaoSensores } from '../services/sensorAguaService.js';
import { auditar } from '../services/auditoriaService.js';

/** GET /api/sensores-agua: sensor identificado por dispositivo, últimas leituras e pendências. */
export async function obterSensoresAgua(req, res, next) {
  try {
    res.json(await situacaoSensores());
  } catch (err) {
    next(err);
  }
}

/** POST /api/sensores-agua/identificar { dispositivo, sensorId, perfil }: a gestão informa o sensor. */
export async function identificarSensorAgua(req, res, next) {
  try {
    const { dispositivo, sensorId, perfil } = req.body ?? {};
    const r = await definirSensor({ dispositivo, sensorId, perfil }, req.usuario);
    await auditar(req, { usuarioId: req.usuario?.id ?? null, acao: 'WATER_SENSOR_SET', resultado: 'SUCCESS', detalhes: { dispositivo, sensorId, perfil, liberadas: r.liberadas } });
    res.json(r);
  } catch (err) {
    next(err);
  }
}

/** GET /api/sensores-agua/consolidado?dias=1|7|30|90: leituras de água consolidadas por sensor (exportação). */
export async function obterConsolidadoAgua(req, res, next) {
  try {
    res.json(await consolidadoAgua(Number(req.query.dias) || 7));
  } catch (err) {
    next(err);
  }
}
