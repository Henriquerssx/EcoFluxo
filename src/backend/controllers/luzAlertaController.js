// Luz de alerta comandada pelo painel (CT56): a gestão acende, apaga ou devolve ao automático.
import { comandarLuz, situacaoLuz } from '../services/luzAlertaService.js';
import { auditar } from '../services/auditoriaService.js';

/** GET /api/luz-alerta: aparelhos, comunicação, estado pelos alertas e último comando manual. */
export async function obterLuzAlerta(req, res, next) {
  try {
    res.json(await situacaoLuz());
  } catch (err) {
    next(err);
  }
}

/** POST /api/luz-alerta { dispositivo, acao: 'ligar' | 'desligar' | 'automatico' }. */
export async function comandarLuzAlerta(req, res, next) {
  const { dispositivo, acao } = req.body ?? {};
  try {
    const r = await comandarLuz({ dispositivo, acao }, req.usuario);
    await auditar(req, { usuarioId: req.usuario?.id ?? null, acao: 'ALERT_LIGHT_COMMAND', resultado: 'SUCCESS', detalhes: { dispositivo, acao, enviada: r.enviada, topico: r.topico } });
    res.json(r);
  } catch (err) {
    if (err.registro) await auditar(req, { usuarioId: req.usuario?.id ?? null, acao: 'ALERT_LIGHT_COMMAND', resultado: 'FAILURE', detalhes: { dispositivo, acao, erro: err.registro.erro } }).catch(() => {});
    next(err);
  }
}
