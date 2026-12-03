// Reconstrução da hora das leituras gravadas sem hora (hora_origem = 'recepcao'): o ESP32 sem NTP
// grava timestamp vazio, e o backend usa a hora da chegada até saber a hora do boot. A conta fica no
// banco (função telemetria_reconstroi_horas do schema.sql), por boot, com o uptime_s de cada linha e
// o motivo do reinício (device_boots). Um boot sem hora só é encaixado quando um boot posterior do
// mesmo dispositivo recebe a hora; até lá, o dispositivo continua na lista de pendentes.
import * as telemetria from '../repositories/telemetriaRepository.js';
import { invalidarCache } from './visaoGeralService.js';
import { invalidarCache as invalidarComparacao } from './comparacaoService.js';
import { recalcularDias, recalcularRecentes } from './fechamentoService.js';

const INTERVALO_MS = 30000;        // conferência dos pendentes
const RELEITURA_MS = 10 * 60000;   // relê do banco os dispositivos pendentes (ex.: após reiniciar o backend)

export const estadoHoras = { pendentes: 0, atualizadas: 0, ultimoErro: null };

const pendentes = new Set();       // devices.id com leituras à espera da hora
let lidoEm = 0;
let rodando = false;

/** Marca dispositivos (devices.id) para a próxima conferência. */
export function marcarPendentes(ids) {
  for (const id of ids) pendentes.add(id);
}

/** Reconstrói a hora dos dispositivos pendentes; quem não tem mais nada à espera sai da lista. */
export async function processarPendentes() {
  if (rodando) return;
  rodando = true;
  try {
    if (Date.now() - lidoEm >= RELEITURA_MS) {
      marcarPendentes(await telemetria.dispositivosSemHora());
      lidoEm = Date.now();
    }
    let mudou = false;
    const diasAfetados = new Set();
    for (const id of [...pendentes]) {
      const r = await telemetria.reconstruirHoras(id);
      if (r.atualizadas > 0) {
        mudou = true;
        estadoHoras.atualizadas += r.atualizadas;
        for (const dia of r.dias_afetados ?? []) diasAfetados.add(dia);
      }
      if (r.restam === 0) pendentes.delete(id);
    }
    // Leituras mudaram de horário: painéis e comparações em cache ficam desatualizados.
    if (mudou) {
      invalidarCache();
      invalidarComparacao();
      const recalcular = diasAfetados.size ? recalcularDias([...diasAfetados]) : recalcularRecentes();
      await recalcular.catch(err => console.error('[fechamento] ' + err.message));
    }
    estadoHoras.ultimoErro = null;
  } catch (err) {
    estadoHoras.ultimoErro = err.message;
    console.error('[hora] ' + err.message);
  } finally {
    estadoHoras.pendentes = pendentes.size;
    rodando = false;
  }
}

export function iniciarReconstrucaoHoras() {
  setInterval(processarPendentes, INTERVALO_MS).unref();
}
