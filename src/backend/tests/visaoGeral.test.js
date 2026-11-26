// Monta a Visão geral com repositórios simulados (sem banco), para conferir os cálculos do painel.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const AGORA = Date.now();
const iso = ms => new Date(ms).toISOString();

const ativos = [
  { id: 'a1', asset_code: 'BANCADA-01', name: 'Bancada de testes', asset_type: 'BANCADA', last_communication_at: iso(AGORA - 5000), location_id: 'l1', locations: { id: 'l1', name: 'Laboratório', building_name: 'Inteli', floor_sector: 'Térreo' } },
  { id: 'a2', asset_code: 'HVAC-01', name: 'Chiller 01', asset_type: 'HVAC_CHILLER', last_communication_at: null, location_id: 'l2', locations: { id: 'l2', name: 'Casa de máquinas', building_name: 'Torre Sul', floor_sector: '12º' } },
];
const dispositivos = [
  { id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'a1', location_id: 'l1', sampling_interval_s: 10, last_ping: iso(AGORA - 5000), is_active: true },
  { id: 'd2', device_code: 'esp32-chiller-01', asset_id: 'a2', location_id: 'l2', sampling_interval_s: 10, last_ping: iso(AGORA - 600000), is_active: true },
];
const leituras = [
  { id: 3, device_id: 'd1', sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', valor: '24.6', unidade: 'C', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 5000) },
  { id: 2, device_id: 'd1', sensor_id: 'AHT10', tipo_medicao: 'umidade_relativa', valor: '61', unidade: '%', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 5000) },
  { id: 1, device_id: 'd1', sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', valor: '24.1', unidade: 'C', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 15000) },
];

// Acumulado de energia: 100 Wh por hora; de água: 50 L por hora (só o dispositivo da bancada publica).
const acumulado = (dev, tipo, ateIso) => {
  if (dev !== 'd1') return null;
  const horas = (Date.parse(ateIso) - (AGORA - 72 * 3600000)) / 3600000;
  return tipo === 'energia_acumulada' ? { valor: horas * 100, unidade: 'Wh', recorded_at: ateIso } : { valor: horas * 50, unidade: 'L', recorded_at: ateIso };
};

mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => ativos, registrarComunicacao: async () => {} } });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => dispositivos, registrarContato: async () => {} } });
// Nesta etapa nenhum limiar gera alertas: a tabela alerts está vazia.
mock.module('../repositories/alertaRepository.js', { namedExports: { listarAbertos: async () => [], listarDesde: async () => [] } });
mock.module('../repositories/telemetriaRepository.js', {
  namedExports: {
    ultimoValorAte: async (dev, tipo, ate) => acumulado(dev, tipo, ate),
    primeiroValorDesde: async () => null,
    ultimasLeituras: async ids => leituras.filter(l => ids.includes(l.device_id)),
    contarDesde: async ids => (ids.includes('d1') ? { total: 100, validas: 97 } : { total: 0, validas: 0 }),
    diagnosticoMedicao: async (ids, tipo) => (ids.includes('d1') && tipo === 'energia_acumulada' ? { leituras: 34, falhas: 34, ultimaValida: null, ultimaLeitura: null } : { leituras: 0, falhas: 0, ultimaValida: null, ultimaLeitura: null }),
    contarDoAtivo: async () => ({ total: 0, validas: 0 }),
    ultimaLeituraDoAtivo: async () => null,
    inserirLote: async () => [],
  },
});

const { montarVisaoGeral } = await import('../services/visaoGeralService.js');

test('Visão geral de todos os edifícios', async () => {
  const d = await montarVisaoGeral('all');
  assert.deepEqual(d.sites, [{ nome: 'Inteli', dispositivos: 1, alertas: 0 }, { nome: 'Torre Sul', dispositivos: 1, alertas: 0 }]);
  assert.deepEqual(d.totais, { sites: 2, ativos: 2, dispositivos: 2, conectados: 1 });
  // 23 horas cheias mais a hora atual até agora (horas alinhadas ao relógio).
  const horas24 = (AGORA - (Math.floor(AGORA / 3600000) * 3600000 - 23 * 3600000)) / 3600000;
  assert.ok(Math.abs(d.energia.total - 0.1 * horas24) < 1e-4, 'energia = 0,1 kWh por hora (tolerância de segundos entre o AGORA do teste e o do cálculo)');
  assert.ok(Math.abs(d.energia.anterior - 2.4) < 1e-9, '24 horas cheias anteriores');
  assert.equal(d.energia.porHora.length, 24);
  assert.ok(Math.abs(d.energia.porHora[0].anterior - 0.1) < 1e-9, 'série das 24 h anteriores');
  assert.ok(Math.abs(d.agua.total - 0.05 * horas24) < 1e-4, 'água = 50 L por hora');
  assert.deepEqual(d.leituras24h, { total: 100, validas: 97, falhas: 3 });
  assert.equal(d.ultimasLeituras.length, 3);
  assert.deepEqual([d.diagnostico.energia.leituras, d.diagnostico.energia.falhas], [34, 34], 'diagnóstico do consumo de energia');
  assert.equal(d.ultimasLeituras[0].dispositivo, 'esp32-bancada-01');
  assert.deepEqual(d.medicoes.map(m => [m.medicao, m.valor]), [['temperatura_ambiente', 24.6], ['umidade_relativa', 61]], 'só a leitura mais nova de cada medição');
  assert.deepEqual(d.dispositivos.map(x => [x.codigo, x.estado]), [['esp32-chiller-01', 'desconectado'], ['esp32-bancada-01', 'conectado']]);
  assert.equal(d.ciclosSemLeitura, 3);
  // Blocos de alerta vazios, mapa zerado e só o chiller (sem comunicação) fora do normal.
  assert.deepEqual([d.alertas.abertos, d.alertas.lista.length, d.reconhecimento.todos.total], [0, 0, 0]);
  assert.equal(d.mapa.dias.length, 14);
  assert.ok(d.mapa.linhas.every(l => l.contagens.every(c => c === 0)));
  assert.equal(d.disponibilidade.percentual, 50);
  assert.deepEqual(d.ativosAtencao.map(a => [a.codigo, a.estado]), [['HVAC-01', 'desconectado']]);
});

test('Visão geral filtrada por edifício sem leituras', async () => {
  const d = await montarVisaoGeral('Torre Sul');
  assert.equal(d.totais.dispositivos, 1);
  assert.equal(d.energia, null, 'Torre Sul não tem dispositivo publicando');
  assert.equal(d.agua, null);
  assert.deepEqual(d.ultimasLeituras, []);
  assert.deepEqual(d.medicoes, []);
  assert.equal(d.leituras24h.total, 0);
});
