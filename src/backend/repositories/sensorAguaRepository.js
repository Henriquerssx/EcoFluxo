// Sensores de água (SP04, #218): escolhas da gestão (tabela sensores_agua_escolhas) e consolidação das
// leituras no banco (função consolidar_agua, database/migracao-sensor-ultrassonico.sql). Devolve o
// resultado do Supabase ({ data, error }) sem lançar: services/sensorAguaService.js trata a tabela ou a
// função ausente e confere antes se o banco está configurado.
import { supabase } from '../database/supabase.js';

const TABELA = 'sensores_agua_escolhas';

/** Todas as escolhas da gestão (sensor_id recebido -> perfil do sensor). */
export function listarEscolhas() {
  return supabase.from(TABELA).select('device_id, sensor_id_recebido, perfil, definido_por, definido_em');
}

/** Grava (ou troca) a escolha da gestão para um dispositivo e sensor_id. */
export function salvarEscolha(linha) {
  return supabase.from(TABELA).upsert(linha, { onConflict: 'device_id,sensor_id_recebido' });
}

/** Consolidado das leituras de água desde uma data, calculado no banco. */
export function consolidar(desdeIso) {
  return supabase.rpc('consolidar_agua', { p_desde: desdeIso });
}
