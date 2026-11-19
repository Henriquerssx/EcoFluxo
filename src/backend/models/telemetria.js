// Telemetria publicada pelo ESP32 em jll/{propriedade}/{ativo}/telemetria (RF05).
// Uma mensagem JSON por medição, com os mesmos campos da linha do CSV e da tabela telemetry.

/**
 * @typedef {Object} PayloadTelemetria
 * @property {string} device_id          código do dispositivo (devices.device_code)
 * @property {string} sensor_id          modelo do sensor (ex.: 'AHT10')
 * @property {string} timestamp_coleta   ISO 8601 com offset, ou '' sem hora sincronizada
 * @property {string} tipo_medicao       ex.: 'energia_acumulada', 'temperatura_ambiente'
 * @property {number|null} valor
 * @property {string} unidade
 * @property {'STATUS_NORMAL'|'STATUS_SENSOR_FAULT'} status
 * @property {number} [pulsos]
 * @property {number} [amostra]
 * @property {number} [boot_id]
 * @property {number} [uptime_s]
 * @property {boolean} [hora_valida]
 */

export const CAMPOS_OBRIGATORIOS = ['device_id', 'sensor_id', 'timestamp_coleta', 'tipo_medicao', 'valor', 'unidade', 'status'];
export const STATUS_VALIDOS = ['STATUS_NORMAL', 'STATUS_SENSOR_FAULT'];

const texto = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const inteiroOuNulo = v => (Number.isInteger(v) && v >= 0 ? v : null);

/**
 * Valida o payload recebido. Retorna { ok: true, dados } ou { ok: false, erro }.
 * @param {unknown} obj
 */
export function validarTelemetria(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, erro: 'payload não é um objeto JSON' };
  const faltam = CAMPOS_OBRIGATORIOS.filter(c => !(c in obj));
  if (faltam.length) return { ok: false, erro: 'faltam campos obrigatórios: ' + faltam.join(', ') };
  if (!texto(obj.device_id, 50)) return { ok: false, erro: 'device_id inválido' };
  if (!texto(obj.sensor_id, 50)) return { ok: false, erro: 'sensor_id inválido' };
  if (!texto(obj.tipo_medicao, 50)) return { ok: false, erro: 'tipo_medicao inválido' };
  if (!texto(obj.unidade, 20)) return { ok: false, erro: 'unidade inválida' };
  if (!STATUS_VALIDOS.includes(obj.status)) return { ok: false, erro: 'status inválido' };
  // valor null vem de NaN no firmware: a tabela exige valor, então a leitura não é gravada.
  if (typeof obj.valor !== 'number' || !Number.isFinite(obj.valor)) return { ok: false, erro: 'valor ausente ou não numérico' };
  if (typeof obj.timestamp_coleta !== 'string') return { ok: false, erro: 'timestamp_coleta inválido' };
  return { ok: true, dados: /** @type {PayloadTelemetria} */ (obj) };
}

/**
 * Hora da coleta: a do dispositivo, se sincronizada (NTP); senão, a da recepção.
 * @param {PayloadTelemetria} p
 * @param {Date} recebidoEm
 */
export function horaDaColeta(p, recebidoEm) {
  if (p.hora_valida !== false && p.timestamp_coleta) {
    const t = new Date(p.timestamp_coleta);
    if (!Number.isNaN(t.getTime())) return { quando: t, horaValida: true };
  }
  return { quando: recebidoEm, horaValida: false };
}

/**
 * Converte o payload em linha da tabela telemetry.
 * @param {PayloadTelemetria} p
 * @param {{ id: string, asset_id: string|null }} dispositivo  linha de devices
 * @param {Date} recebidoEm
 */
export function paraLinha(p, dispositivo, recebidoEm) {
  const { quando, horaValida } = horaDaColeta(p, recebidoEm);
  return {
    device_id: dispositivo.id,
    asset_id: dispositivo.asset_id,
    sensor_id: p.sensor_id,
    tipo_medicao: p.tipo_medicao,
    valor: p.valor,
    unidade: p.unidade,
    status: p.status,
    pulsos: inteiroOuNulo(p.pulsos) ?? 0,
    amostra: inteiroOuNulo(p.amostra),
    boot_id: inteiroOuNulo(p.boot_id),
    uptime_s: inteiroOuNulo(p.uptime_s),
    hora_valida: horaValida,
    recorded_at: quando.toISOString(),
  };
}
