// Comparação entre edifícios com repositórios simulados (sem banco).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const DIA = 86400000, agora = Date.now();
const locais = [
  { id: 'la', name: 'Térreo', building_name: 'Edifício A' },
  { id: 'lb', name: 'Bancada', building_name: 'Edifício B' },
];
const dispositivos = [{ id: 'da', location_id: 'la', asset_id: null }, { id: 'db', location_id: 'lb', asset_id: null }];
// Acumulado linear: A gasta 10 kWh e 2 m³ por dia; B, 4 kWh e 1 m³ por dia, desde 40 dias atrás.
const taxa = { da: { energia_acumulada: 10000, volume_acumulado: 2000 }, db: { energia_acumulada: 4000, volume_acumulado: 1000 } };
const valorEm = (dev, tipo, ms) => ({ valor: String(((ms - (agora - 40 * DIA)) / DIA) * taxa[dev][tipo]), unidade: tipo === 'energia_acumulada' ? 'Wh' : 'L', recorded_at: new Date(ms).toISOString() });

mock.module('../repositories/ativoRepository.js', { namedExports: { listarLocais: async () => locais, listarComLocal: async () => [] } });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => dispositivos } });
mock.module('../repositories/telemetriaRepository.js', {
  namedExports: {
    ultimoValorAte: async (dev, tipo, ate) => valorEm(dev, tipo, Math.min(new Date(ate).getTime(), agora)),
    primeiroValorDesde: async () => null,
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

test('Comparação: no máximo N consultas ao mesmo tempo', async () => {
  const fila = limitar(3);
  let agora = 0, pico = 0;
  const tarefa = () => fila(async () => { agora++; pico = Math.max(pico, agora); await new Promise(r => setTimeout(r, 5)); agora--; return 1; });
  const r = await Promise.all(Array.from({ length: 20 }, tarefa));
  assert.equal(r.length, 20);
  assert.equal(pico, 3);
});

