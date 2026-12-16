// Vibração da carcaça do ar-condicionado (MPU-6050, RMS em g a cada 10 s): regras puras do cartão de
// vibração (GET /api/vibracao). A leitura atual traz a resultante e os eixos X, Y e Z; a série junta as
// leituras válidas em janelas e guarda o maior valor de cada uma (o pico é o que importa para o alerta).
import { limiaresPara } from './regrasAlerta.js';

export const TIPOS_VIBRACAO = ['vibracao_rms', 'vibracao_rms_x', 'vibracao_rms_y', 'vibracao_rms_z'];
/** Períodos aceitos (horas) e o tamanho da janela de cada um (minutos). */
export const JANELA_MIN = { 1: 2, 6: 10, 24: 30 };
export const HORAS_PADRAO = 6;

/** Período pedido na query (?horas=1|6|24). Sem valor, 6 h; valor fora da lista devolve null. */
export function horasPedidas(valor) {
  if (valor === undefined || valor === null || valor === '') return HORAS_PADRAO;
  const h = Number(valor);
  return Object.hasOwn(JANELA_MIN, h) ? h : null;
}

/**
 * Leitura atual do ativo a partir das últimas leituras (da mais nova para a mais antiga): a resultante
 * mais recente e os eixos lidos no mesmo ciclo (até 60 s de diferença). Falha de sensor vem sem valor.
 * @returns {{ valor: number|null, eixos: { x: number|null, y: number|null, z: number|null }, status: string, em: string, sensor: string, deviceId: string } | null}
 */
export function leituraAtual(linhas) {
  const rms = linhas.find(l => l.tipo_medicao === 'vibracao_rms');
  if (!rms) return null;
  const t0 = Date.parse(rms.recorded_at);
  const eixo = tipo => {
    const l = linhas.find(x => x.tipo_medicao === tipo && x.device_id === rms.device_id && Math.abs(Date.parse(x.recorded_at) - t0) <= 60000);
    return l && l.status === 'STATUS_NORMAL' ? Number(l.valor) : null;
  };
  const falha = rms.status === 'STATUS_SENSOR_FAULT';
  return {
    valor: falha ? null : Number(rms.valor),
    eixos: falha ? { x: null, y: null, z: null } : { x: eixo('vibracao_rms_x'), y: eixo('vibracao_rms_y'), z: eixo('vibracao_rms_z') },
    status: rms.status, em: rms.recorded_at, sensor: rms.sensor_id, deviceId: rms.device_id,
  };
}

/**
 * Série em janelas de `janelaMin` minutos (leituras em ordem cronológica): o maior valor de cada janela.
 * Janelas sem leitura ficam de fora (o gráfico não inventa zero onde não houve medição).
 * @returns {{ em: string, valor: number }[]}
 */
export function serieEmJanelas(linhas, janelaMin) {
  const ms = janelaMin * 60000, porJanela = new Map();
  for (const l of linhas) {
    const v = Number(l.valor), t = Date.parse(l.recorded_at);
    if (!Number.isFinite(v) || !Number.isFinite(t)) continue;
    const k = Math.floor(t / ms) * ms;
    if (!porJanela.has(k) || v > porJanela.get(k)) porJanela.set(k, v);
  }
  return [...porJanela].sort((a, b) => a[0] - b[0]).map(([k, valor]) => ({ em: new Date(k).toISOString(), valor }));
}

/** Limiares que valem para a vibração do ativo (cadastro da gestão ou padrão ISO 10816), sentido "acima". */
export function limiaresVibracao(ativo, cadastrados = []) {
  const f = limiaresPara(ativo, 'vibracao_rms', cadastrados).find(x => x.sentido === 'acima');
  return f ? { atencao: f.atencao ?? null, critico: f.critico ?? null, origem: f.origem } : { atencao: null, critico: null, origem: 'padrao' };
}
