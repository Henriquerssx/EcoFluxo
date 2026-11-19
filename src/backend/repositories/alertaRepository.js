// Alertas (tabela alerts): só leitura nesta etapa.
import { exigirBanco, verificar } from '../database/supabase.js';
import { STATUS_ABERTOS } from '../models/alerta.js';

const CAMPOS = 'id, asset_id, tipo_medicao, measured_value, unidade, severity, status, title, message, escalated_to_critical, acknowledged_at, created_at';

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
