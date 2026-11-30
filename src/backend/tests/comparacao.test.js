// Comparação entre edifícios com repositórios simulados (sem banco).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const DIA = 86400000, agora = Date.now();
const locais = [
  { id: 'la', name: 'Térreo', building_name: 'Edifício A', area_m2: '1000', occupants_count: 100 },
  { id: 'lb', name: 'Bancada', building_name: 'Edifício B', area_m2: '200', occupants_count: 10 },
];
const dispositivos = [{ id: 'da', device_code: 'esp-a', location_id: 'la', asset_id: null }, { id: 'db', device_code: 'esp-b', location_id: 'lb', asset_id: null }];
const ativos = [{ id: 'qa', asset_code: 'QUADRO-A', name: 'Caixa de energia', asset_type: 'QUADRO_ELETRICO', location_id: 'la' }];
// Acumulado linear: A gasta 10 kWh e 2 m³ por dia; B, 4 kWh e 1 m³ por dia, desde 40 dias atrás.
const taxa = { da: { energia_acumulada: 10000, volume_acumulado: 2000 }, db: { energia_acumulada: 4000, volume_acumulado: 1000 } };
const valorEm = (dev, tipo, ms) => ({ valor: String(((ms - (agora - 40 * DIA)) / DIA) * taxa[dev][tipo]), unidade: tipo === 'energia_acumulada' ? 'Wh' : 'L', recorded_at: new Date(ms).toISOString() });

mock.module('../repositories/ativoRepository.js', { namedExports: { listarLocais: async () => locais, listarComLocal: async () => ativos } });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => dispositivos } });
mock.module('../repositories/telemetriaRepository.js', {
  namedExports: {
    ultimoValorAte: async (dev, tipo, ate) => valorEm(dev, tipo, Math.min(new Date(ate).getTime(), agora)),
    primeiroValorDesde: async () => null,
    contarMedicoesDesde: async () => ({ total: 100, validas: 100, falhas: 0 }),
    ultimasLeituras: async () => [{ device_id: 'da', tipo_medicao: 'energia_acumulada', sensor_id: 'SCT-013', valor: '5', unidade: 'Wh', status: 'STATUS_NORMAL', recorded_at: new Date(agora).toISOString() }],
  },
});
const { limitar, montarComparacao } = await import('../services/comparacaoService.js');

test('Comparação: consumo de energia e de água de cada edifício no período', async () => {
  const r = await montarComparacao(7);
  assert.equal(r.dias, 7);
  const [a, b] = r.edificios;
  assert.equal(a.nome, 'Edifício A');
  assert.ok(Math.abs(a.energiaKwh - 70) < 0.01, 'A: 10 kWh/dia × 7 dias');
  assert.ok(Math.abs(a.aguaM3 - 14) < 0.01, 'A: 2 m³/dia × 7 dias');
  assert.ok(Math.abs(b.energiaKwh - 28) < 0.01, 'B: 4 kWh/dia × 7 dias');
  assert.ok(Math.abs(b.aguaM3 - 7) < 0.01, 'B: 1 m³/dia × 7 dias');
  const r30 = await montarComparacao(99);
  assert.equal(r30.dias, 30, 'período fora da lista vira 30 dias');
});

test('Comparação: intensidades por área e ocupante, série diária, índice e rastreabilidade', async () => {
  const r = await montarComparacao(7);
  const [a, b] = r.edificios;
  assert.equal(r.inicioDosDias.length, 7);
  assert.equal(a.porDia.energia.length, 7);
  assert.ok(Math.abs(a.porDia.energia[3] - 10) < 0.01, '10 kWh por dia');
  assert.equal(a.diasComDados.energia, 7);
  assert.ok(Math.abs(a.intensidades.euiKwhM2 - 0.07) < 1e-6, 'A: 70 kWh / 1000 m²');
  assert.ok(Math.abs(b.intensidades.euiKwhM2 - 0.14) < 1e-6, 'B: 28 kWh / 200 m²');
  assert.ok(Math.abs(a.intensidades.litrosPorOcupanteDia - 20) < 0.01, 'A: 2000 L/dia / 100 pessoas');
  // A é melhor por área e por ocupante (energia e água): índice 100; B fica abaixo.
  assert.equal(a.posicao, 1);
  assert.ok(Math.abs(a.indice - 100) < 1e-6);
  assert.ok(b.indice < a.indice && b.posicao === 2);
  const fonte = a.fontes.find(f => f.medicao === 'energia_acumulada');
  assert.equal(fonte.ativo.codigo, 'QUADRO-A', 'a energia do edifício A vem da caixa de energia');
  assert.equal(fonte.dispositivo, 'esp-a');
  assert.equal(fonte.sensor, 'SCT-013');
  assert.ok(Math.abs(fonte.consumo - 70) < 0.01);
});

test('Comparação: no máximo N consultas ao mesmo tempo', async () => {
  const fila = limitar(3);
  let agora = 0, pico = 0;
  const tarefa = () => fila(async () => { agora++; pico = Math.max(pico, agora); await new Promise(r => setTimeout(r, 5)); agora--; return 1; });
  const r = await Promise.all(Array.from({ length: 20 }, tarefa));
  assert.equal(r.length, 20);
  assert.equal(pico, 3);
});

