// Ativos (tabela assets) e dispositivos (tabela devices): edifício e estado exibido no painel (RF07).
import { STATUS_ABERTOS, nivelDoAlerta, TIPOS_AVISO } from './alerta.js';

/**
 * @typedef {Object} Ativo
 * @property {string} id
 * @property {string} asset_code
 * @property {string} name
 * @property {string} asset_type
 * @property {string|null} last_communication_at
 * @property {{ id: string, name: string, building_name: string, floor_sector: string|null }} locations
 */

export const ESTADOS = ['critico', 'atencao', 'desconectado', 'normal'];

/** Nome do edifício do ativo. */
export const siteDoAtivo = ativo => ativo?.locations?.building_name ?? 'Sem edifício';

/**
 * Tempo sem leitura para ficar Desconectado (RF07): 3 ciclos nominais (devices.sampling_interval_s).
 * Sem ciclo cadastrado, usa o valor padrão.
 */
export const heartbeatDe = (dispositivo, ciclos, padraoS) =>
  dispositivo?.sampling_interval_s ? dispositivo.sampling_interval_s * ciclos : padraoS;

/**
 * Conectado se o último contato aconteceu dentro do heartbeat; senão, Desconectado.
 * @returns {'conectado'|'desconectado'}
 */
export function estadoDeComunicacao(ultimoIso, agoraMs, heartbeatS) {
  const ultimo = ultimoIso ? new Date(ultimoIso).getTime() : 0;
  return ultimo && agoraMs - ultimo <= heartbeatS * 1000 ? 'conectado' : 'desconectado';
}

/**
 * Estado do ativo: Desconectado se passou do heartbeat; senão, o nível do alerta aberto mais grave
 * gravado na tabela alerts; sem alerta, Normal.
 */
export function estadoDoAtivo(ativo, alertas, agoraMs, heartbeatS) {
  if (estadoDeComunicacao(ativo.last_communication_at, agoraMs, heartbeatS) === 'desconectado') return 'desconectado';
  // Avisos (comunicação e avisos da gestão) são informativos: não mudam o estado nem a disponibilidade.
  const abertos = alertas.filter(a => STATUS_ABERTOS.includes(a.status) && !TIPOS_AVISO.includes(a.tipo_medicao));
  if (abertos.some(a => nivelDoAlerta(a) === 'critico')) return 'critico';
  if (abertos.length) return 'atencao';
  return 'normal';
}

/**
 * Dispositivo que alimenta o ativo, para o ciclo do heartbeat: o ligado ao ativo ou, na consolidação
 * por local, o que está no mesmo local. Havendo mais de um, vale o de ciclo mais longo.
 */
export function dispositivoDoAtivo(ativo, dispositivos) {
  const candidatos = dispositivos.filter(d => d.asset_id === ativo.id || (ativo.location_id && d.location_id === ativo.location_id));
  return candidatos.sort((a, b) => (b.sampling_interval_s ?? 0) - (a.sampling_interval_s ?? 0))[0] ?? null;
}
