// Telas de Ativos e Alertas com repositórios simulados (sem banco).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const AGORA = Date.now();
const iso = ms => new Date(ms).toISOString();
const loc = { id: 'l1', name: 'Bancada', building_name: 'Inteli', floor_sector: 'Térreo' };
const ativos = [
  { id: 'bomba', asset_code: 'CAIXA-AGUA-01', name: "Caixa d'água", asset_type: 'CAIXA_DAGUA', specialty: 'hidraulica', is_tier_1: true, last_communication_at: iso(AGORA - 5000), location_id: 'l1', locations: loc },
  { id: 'ar', asset_code: 'HVAC-01', name: 'Ar-condicionado', asset_type: 'HVAC', specialty: 'climatizacao', is_tier_1: true, last_communication_at: iso(AGORA - 600000), location_id: 'l1', locations: loc },
  { id: 'pessoas', asset_code: 'PRESENCA-01', name: 'Presença de pessoas', asset_type: 'PRESENCA', specialty: 'manutencao_geral', is_tier_1: false, last_communication_at: iso(AGORA - 5000), location_id: 'l1', locations: loc },
];
const dispositivos = [{ id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'ar', location_id: 'l1', sampling_interval_s: 10, last_ping: iso(AGORA - 5000), is_active: true }];
const leituras = [
  { id: 4, device_id: 'd1', asset_id: 'bomba', sensor_id: 'YF-S201', tipo_medicao: 'volume_acumulado', valor: '12.5', unidade: 'L', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 5000) },
  { id: 3, device_id: 'd1', asset_id: 'bomba', sensor_id: 'YF-S201', tipo_medicao: 'vazao_instantanea', valor: '3.2', unidade: 'L/min', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 5000) },
  { id: 5, device_id: 'd1', asset_id: 'ar', sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', valor: '24.6', unidade: 'C', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 5000) },
  { id: 2, device_id: 'd1', asset_id: 'pessoas', sensor_id: 'VL53L0X', tipo_medicao: 'passagens', valor: '3', unidade: 'un', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 5000) },
  { id: 1, device_id: 'd1', asset_id: 'bomba', sensor_id: 'YF-S201', tipo_medicao: 'vazao_instantanea', valor: '2.9', unidade: 'L/min', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 15000) },
];
const alertas = [{ id: 'x1', asset_id: 'bomba', tipo_medicao: 'vazao_instantanea', measured_value: 26, unidade: 'L/min', severity: 'Crítico', status: 'PENDENTE', title: 'Bomba: vazão', message: '', escalated_to_critical: false, acknowledged_at: null, created_at: iso(AGORA - 10 * 60000) }];

mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => ativos } });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => dispositivos } });
mock.module('../repositories/telemetriaRepository.js', { namedExports: { ultimasDosAtivos: async () => leituras } });
mock.module('../repositories/alertaRepository.js', { namedExports: { listarAbertos: async () => alertas, listarRecentes: async () => alertas, listarLimiares: async () => [] } });

const { montarAtivos } = await import('../services/ativosService.js');
const { montarAlertas } = await import('../services/alertasService.js');

test('Ativos: estado, grupo e leituras consolidadas', async () => {
  const r = await montarAtivos();
  assert.deepEqual(r.ativos.map(a => [a.codigo, a.estado, a.grupo]), [['CAIXA-AGUA-01', 'critico', 'agua'], ['HVAC-01', 'desconectado', 'climatizacao'], ['PRESENCA-01', 'normal', 'presenca']]);
  const bomba = r.ativos[0];
  assert.deepEqual(bomba.medicoes.map(m => [m.medicao, m.valor]), [['vazao_instantanea', 3.2], ['volume_acumulado', 12.5]], 'última de cada medição, na ordem do grupo');
  assert.equal(bomba.principal.medicao, 'vazao_instantanea');
  assert.equal(bomba.dispositivo, 'esp32-bancada-01', 'dispositivo do mesmo local');
  const ar = r.ativos[1];
  assert.deepEqual(ar.medicoes.map(m => m.medicao), ['temperatura_ambiente'], 'presença não entra nas leituras do ar-condicionado');
  assert.deepEqual(ar.relacionadas.map(m => [m.medicao, m.ativo]), [['passagens', 'Presença de pessoas']], 'presença aparece só como referência');
  assert.deepEqual(r.ativos[2].relacionadas, []);
  assert.equal(r.grupos.length, 4);
});

test('Alertas: lidos da tabela com ativo e local', async () => {
  const r = await montarAlertas();
  assert.equal(r.alertas.length, 1);
  assert.deepEqual([r.alertas[0].nivel, r.alertas[0].codigo, r.alertas[0].local, r.alertas[0].haMin], ['critico', 'CAIXA-AGUA-01', 'Inteli · Bancada · Térreo', 10]);
  assert.equal(r.alertas[0].escalonaEm, null, 'Crítico desde a abertura: sem contador');
});

test('Alertas: contador do escalonamento (SP05) na Central, com o prazo padrão e só enquanto aguarda', async () => {
  const original = { ...alertas[0] };
  try {
    Object.assign(alertas[0], { severity: 'Atenção' });
    const aberto = Date.parse(alertas[0].created_at);
    assert.equal((await montarAlertas()).alertas[0].escalonaEm, new Date(aberto + 30 * 60000).toISOString(), 'sem cadastro: 30 min após a abertura');
    Object.assign(alertas[0], { status: 'CONFIRMADO' });
    assert.equal((await montarAlertas()).alertas[0].escalonaEm, null, 'confirmado: o contador some');
  } finally {
    Object.assign(alertas[0], original);
  }
});
