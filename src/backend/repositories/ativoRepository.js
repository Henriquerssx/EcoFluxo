// Ativos (tabela assets) com o local e o edifício (tabela locations).
import { exigirBanco, verificar } from '../database/supabase.js';

const CAMPOS = 'id, asset_code, name, asset_type, specialty, is_tier_1, last_communication_at, location_id, locations(id, name, building_name, floor_sector)';

/** Locais com o edifício (base da comparação entre edifícios). */
export async function listarLocais() {
  return verificar(await exigirBanco().from('locations').select('id, name, building_name, area_m2, occupants_count').order('building_name'), 'listar locais');
}

export async function listarComLocal() {
  return verificar(await exigirBanco().from('assets').select(CAMPOS).order('asset_code'), 'listar ativos');
}

/** Atualiza o heartbeat dos ativos que receberam leitura (RF07). */
export async function registrarComunicacao(ids, quandoIso) {
  if (!ids.length) return;
  verificar(await exigirBanco().from('assets').update({ last_communication_at: quandoIso }).in('id', ids), 'atualizar last_communication_at');
}
