// Telemetria publicada pelo ESP32 em jll/{propriedade}/{ativo}/telemetria (RF05).
// Uma mensagem JSON por medição, com os mesmos campos da linha do CSV e da tabela telemetry.
// amostra e boot_id são obrigatórios: com device_id, sensor_id e tipo_medicao formam a chave única
// da tabela, que descarta os reenvios do cartão (RN07).

/**
 * @typedef {Object} PayloadTelemetria
 * @property {string} device_id          código do dispositivo (devices.device_code)
 * @property {string} sensor_id          modelo do sensor (ex.: 'AHT10')
 * @property {string} timestamp_coleta   ISO 8601 com offset, ou '' sem hora sincronizada
 * @property {string} tipo_medicao       ex.: 'energia_acumulada', 'temperatura_ambiente'
 * @property {number} valor              NaN ou infinito chegam como 0 com STATUS_SENSOR_FAULT
 * @property {string} unidade
 * @property {'STATUS_NORMAL'|'STATUS_SENSOR_FAULT'} status
 * @property {number} [pulsos]
 * @property {number} amostra            sequencial da amostra (armazenamento.cpp)
 * @property {number} boot_id            inicialização do ESP32 (0 se o cartão não foi lido)
 * @property {number} [uptime_s]
 * @property {boolean} [hora_valida]
 */

/**
 * Linha do cartão gravada no início de cada boot, com o código do motivo do reinício
 * (esp_reset_reason) no valor. Não é medição: vai para device_boots e serve à reconstrução da hora
 * (função telemetria_reconstroi_horas do schema.sql).
 */
export const TIPO_MOTIVO_REINICIO = 'motivo_reinicio';

export const CAMPOS_OBRIGATORIOS = ['device_id', 'sensor_id', 'timestamp_coleta', 'tipo_medicao', 'valor', 'unidade', 'status'];
export const STATUS_VALIDOS = ['STATUS_NORMAL', 'STATUS_SENSOR_FAULT'];

const texto = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
// Faixas das colunas: boot_id é INTEGER (até 2.147.483.647); amostra, uptime_s e pulsos são BIGINT
// (limitados ao inteiro seguro do JavaScript). Valor fora da faixa faria o banco recusar o lote.
const MAX_INTEGER = 2147483647;
const inteiroOuNulo = v => (Number.isSafeInteger(v) && v >= 0 ? v : null);
const inteiroValido = v => Number.isSafeInteger(v) && v >= 0;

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
  if (typeof obj.valor !== 'number' || !Number.isFinite(obj.valor)) return { ok: false, erro: 'valor ausente ou não numérico' };
  if (!inteiroValido(obj.amostra)) return { ok: false, erro: 'amostra ausente ou inválida' };
  if (!inteiroValido(obj.boot_id) || obj.boot_id > MAX_INTEGER) return { ok: false, erro: 'boot_id ausente ou inválido' };
  if (typeof obj.timestamp_coleta !== 'string') return { ok: false, erro: 'timestamp_coleta inválido' };
  return { ok: true, dados: /** @type {PayloadTelemetria} */ (obj) };
}

/** Colunas aceitas em jll/{propriedade}/{ativo}/telemetria/lote. */
export const COLUNAS_LOTE = ['amostra', 'boot_id', 'uptime_s', 'timestamp_coleta', 'hora_valida', 'tipo_medicao', 'valor', 'unidade', 'status', 'pulsos'];
export const MAX_LINHAS_LOTE = 200;

/**
 * Converte um lote do backlog (um sensor, várias linhas) em payloads individuais, no mesmo formato
 * de {base}/telemetria, para passar por validarTelemetria. hora_valida vem como 1/0.
 * Retorna { ok: true, itens } ou { ok: false, erro } (lote malformado: nada é aproveitado).
 * @param {unknown} obj
 */
export function itensDoLote(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, erro: 'lote não é um objeto JSON' };
  if (!texto(obj.device_id, 50) || !texto(obj.sensor_id, 50)) return { ok: false, erro: 'device_id ou sensor_id inválido' };
  if (!Array.isArray(obj.colunas) || !Array.isArray(obj.linhas)) return { ok: false, erro: 'faltam colunas ou linhas' };
  const indice = COLUNAS_LOTE.map(c => obj.colunas.indexOf(c));
  if (indice.some(i => i < 0)) return { ok: false, erro: 'colunas incompletas' };
  if (obj.linhas.length > MAX_LINHAS_LOTE) return { ok: false, erro: 'lote com mais de ' + MAX_LINHAS_LOTE + ' linhas' };
  const itens = obj.linhas.map(l => {
    if (!Array.isArray(l)) return null;
    const p = { device_id: obj.device_id, sensor_id: obj.sensor_id };
    COLUNAS_LOTE.forEach((c, k) => { p[c] = l[indice[k]]; });
    p.hora_valida = p.hora_valida === 1 || p.hora_valida === true;
    return p;
  });
  return { ok: true, itens };
}

/**
 * Hora da coleta: a do dispositivo, se sincronizada (NTP); senão, a da recepção, depois corrigida
 * pela reconstrução da hora (hora_origem 'recepcao' até lá).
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
    hora_origem: horaValida ? 'dispositivo' : 'recepcao',
    recorded_at: quando.toISOString(),
  };
}
