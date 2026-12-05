// Dispositivos IoT (tabela devices): o device_code é o device_id publicado pelo ESP32.
import { exigirBanco, verificar } from '../database/supabase.js';

const CAMPOS = 'id, device_code, asset_id, location_id, sampling_interval_s, last_ping, is_active, topico_mqtt';

export async function listarAtivos() {
  return verificar(await exigirBanco().from('devices').select(CAMPOS).eq('is_active', true), 'listar dispositivos');
}

/** Marca o último contato dos dispositivos (heartbeat do dispositivo). */
export async function registrarContato(ids, quandoIso) {
  if (!ids.length) return;
  verificar(await exigirBanco().from('devices').update({ last_ping: quandoIso }).in('id', ids), 'atualizar last_ping');
}
