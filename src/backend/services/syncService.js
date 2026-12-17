// Sincronização do envio a partir do cartão (plano de envio, seção 5): a cada conexão com o broker e
// no fim do backlog, o ESP32 publica em {base}/sync/pedido
//   {"device_id":"esp32-bancada-01","boot_id":3}            (opcional: "apos":{"AHT10":150})
// e recebe em {base}/sync/resposta, por sensor_id, a maior amostra gravada e até 5 intervalos que
// faltam nas últimas 17.280 amostras (48 h a 10 s), do mais antigo para o mais novo:
//   {"boot_id":7,"sensores":{"AHT10":{"ultima":1240,"faltam":[[150,160]]}}}
// "apos" descarta os intervalos que terminam até a amostra informada (já tentados pelo dispositivo e
// ausentes do cartão), para que não escondam intervalos mais novos.
// "pedido" (número aleatório do firmware, novo a cada pedido) volta na resposta: o ESP32 só aceita a
// resposta com o número do pedido em curso e descarta uma antiga ou publicada por outro cliente.
import * as telemetria from '../repositories/telemetriaRepository.js';
import { publicar } from './mqttService.js';

const ESPERA_FILA_MS = 5000;   // espera máxima para a fila de ingestão gravar o que é do dispositivo
const PASSO_FILA_MS = 250;

const dormir = ms => new Promise(r => setTimeout(r, ms));

/** Valida o pedido. Retorna { ok: true, codigo, apos } ou { ok: false, erro }. */
export function validarPedido(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, erro: 'pedido não é um objeto JSON' };
  if (typeof obj.device_id !== 'string' || !obj.device_id || obj.device_id.length > 50) return { ok: false, erro: 'device_id inválido' };
  if (obj.pedido !== undefined && (!Number.isInteger(obj.pedido) || obj.pedido < 0 || obj.pedido > 0xFFFFFFFF)) return { ok: false, erro: 'pedido inválido' };
  const apos = {};
  if (obj.apos !== undefined) {
    if (!obj.apos || typeof obj.apos !== 'object' || Array.isArray(obj.apos)) return { ok: false, erro: 'apos inválido' };
    for (const [sensor, amostra] of Object.entries(obj.apos)) {
      if (!Number.isInteger(amostra) || amostra < 0 || sensor.length > 50) return { ok: false, erro: 'apos inválido' };
      apos[sensor] = amostra;
    }
  }
  return { ok: true, codigo: obj.device_id, apos, pedido: obj.pedido };
}

/**
 * Responde um pedido de sincronização em {prefixo}/sync/resposta.
 * @param {string} prefixo  jll/{propriedade}/{ativo} do tópico do pedido
 * @param {unknown} obj     pedido já convertido de JSON
 * @param {{ dispositivoPorCodigo: (c: string) => Promise<{ id: string } | null>, filaTemDoDispositivo: (c: string) => boolean }} ingestao
 */
export async function responderSync(prefixo, obj, ingestao, espera = { maxMs: ESPERA_FILA_MS, passoMs: PASSO_FILA_MS }) {
  const v = validarPedido(obj);
  if (!v.ok) { console.warn('[sync] pedido ignorado em ' + prefixo + ': ' + v.erro); return null; }
  const dispositivo = await ingestao.dispositivoPorCodigo(v.codigo);
  if (!dispositivo) { console.warn('[sync] dispositivo "' + v.codigo + '" não cadastrado: pedido ignorado'); return null; }
  // Só responde no tópico do próprio dispositivo (ninguém lê o estado de outro).
  if (ingestao.origemConfere && !ingestao.origemConfere(v.codigo, prefixo, dispositivo)) return null;
  // Leituras do dispositivo ainda na fila entram antes da consulta; passado o prazo, responde assim
  // mesmo (o que for reenviado a mais é descartado pela chave única).
  for (let t = 0; t < espera.maxMs && ingestao.filaTemDoDispositivo(v.codigo); t += espera.passoMs) await dormir(espera.passoMs);
  const estado = await telemetria.estadoSincronizacao(dispositivo.id, v.apos);
  // Firmware anterior (sem "pedido") recebe a resposta como antes; nunca retida (evita replay).
  const resposta = v.pedido === undefined ? estado : { pedido: v.pedido, ...estado };
  publicar(prefixo + '/sync/resposta', resposta, { retain: false });
  return resposta;
}
