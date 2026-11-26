// Alertas (tabela alerts) e limiares (tabela asset_thresholds), RF08 / RF09.
import { exigirBanco, verificar } from '../database/supabase.js';
import { STATUS_ABERTOS } from '../models/alerta.js';

const CAMPOS = 'id, asset_id, device_id, telemetry_id, tipo_medicao, measured_value, unidade, severity, status, title, message, escalated_to_critical, acknowledged_by, acknowledged_at, technical_notes, resolved_at, created_at';

export async function listarAbertos() {
  return verificar(await exigirBanco().from('alerts').select(CAMPOS).in('status', STATUS_ABERTOS).order('created_at', { ascending: false }), 'listar alertas abertos') ?? [];
}

/** Alertas criados desde uma data (inclui resolvidos), para o mapa de ocorrências. */
export async function listarDesde(desdeIso) {
  return verificar(await exigirBanco().from('alerts').select('asset_id, created_at').gte('created_at', desdeIso), 'listar ocorrências') ?? [];
}

/** Alertas criados desde uma data, de qualquer situação, do mais novo para o mais antigo (Central de alertas). */
export async function listarRecentes(desdeIso) {
  return verificar(await exigirBanco().from('alerts').select(CAMPOS).gte('created_at', desdeIso).order('created_at', { ascending: false }), 'listar alertas') ?? [];
}

/** Um alerta pelo id, ou null. */
export async function buscar(id) {
  return verificar(await exigirBanco().from('alerts').select(CAMPOS).eq('id', id).maybeSingle(), 'buscar alerta');
}

/** Histórico de alertas de um ativo, do mais novo para o mais antigo. */
export async function doAtivo(assetId, limite = 10) {
  return verificar(await exigirBanco().from('alerts').select(CAMPOS).eq('asset_id', assetId).order('created_at', { ascending: false }).limit(limite), 'histórico do ativo') ?? [];
}

/** Último alerta de um ativo para uma grandeza (para a supressão de repetidos). */
export async function ultimoDoPar(assetId, tipo) {
  const r = await exigirBanco().from('alerts').select('id, status, created_at, resolved_at')
    .eq('asset_id', assetId).eq('tipo_medicao', tipo).order('created_at', { ascending: false }).limit(1);
  return (verificar(r, 'último alerta') ?? [])[0] ?? null;
}

export async function inserir(alerta) {
  return verificar(await exigirBanco().from('alerts').insert(alerta).select(CAMPOS).single(), 'criar alerta');
}

/**
 * Muda o alerta só se ele ainda estiver na situação esperada (evita dois técnicos mudarem ao mesmo tempo).
 * @returns {Promise<object|null>} o alerta atualizado, ou null se a situação já tinha mudado
 */
export async function atualizarSe(id, statusEsperado, campos) {
  const r = await exigirBanco().from('alerts').update(campos).eq('id', id).eq('status', statusEsperado).select(CAMPOS);
  return (verificar(r, 'atualizar alerta') ?? [])[0] ?? null;
}

/** Pendentes ainda não escalonados, criados antes de um instante. */
export async function pendentesAntesDe(antesIso) {
  const r = await exigirBanco().from('alerts').select(CAMPOS).eq('status', 'PENDENTE').eq('escalated_to_critical', false).lte('created_at', antesIso);
  return verificar(r, 'listar pendentes') ?? [];
}

/** Limiares cadastrados pela gestão (asset_thresholds). */
export async function listarLimiares() {
  return verificar(await exigirBanco().from('asset_thresholds').select('asset_type, location_id, tipo_medicao, unidade, attention_threshold, critical_threshold, ack_timeout_minutes, hysteresis_minutes'), 'listar limiares') ?? [];
}

/** Eventos de auditoria de um alerta (mudanças de situação), do mais antigo para o mais novo. */
export async function eventosDoAlerta(id) {
  const r = await exigirBanco().from('audit_logs').select('user_id, action, result, details, created_at').eq('details->>alerta', id).order('created_at', { ascending: true }).limit(50);
  return verificar(r, 'histórico do alerta') ?? [];
}

/** Nomes dos usuários (profiles) pelos ids. */
export async function nomesDosUsuarios(ids) {
  if (!ids.length) return new Map();
  const r = await exigirBanco().from('profiles').select('id, full_name').in('id', ids);
  return new Map((verificar(r, 'nomes dos usuários') ?? []).map(p => [p.id, p.full_name]));
}
