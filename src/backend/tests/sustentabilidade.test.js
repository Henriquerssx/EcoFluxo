// Índice ponderado de sustentabilidade (models/sustentabilidade.js): critérios de elegibilidade e pesos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PESOS, intensidades, motivosInelegivel, pontuar } from '../models/sustentabilidade.js';

const base = (o = {}) => ({
  nome: 'X', areaM2: 1000, ocupantes: 100, energiaKwh: 300, aguaM3: 60,
  leituras: { total: 100, validas: 100, falhas: 0 }, diasComDados: { energia: 30, agua: 30 }, ...o,
});

test('Pesos proporcionais aos pontos do LEED O+M: energia 33, água 15', () => {
  assert.ok(Math.abs(PESOS.energia - 33 / 48) < 1e-9);
  assert.ok(Math.abs(PESOS.energia + PESOS.agua - 1) < 1e-9);
});

test('Intensidades: EUI e WUI do período e anualizadas, kWh por ocupante e L/ocupante·dia', () => {
  const i = intensidades(base(), 30);
  assert.equal(i.euiKwhM2, 0.3);
  assert.ok(Math.abs(i.euiAnualKwhM2 - 3.65) < 1e-9);
  assert.equal(i.kwhPorOcupante, 3);
  assert.equal(i.litrosPorOcupanteDia, 20);
  assert.equal(intensidades(base({ areaM2: null }), 30).euiKwhM2, null, 'sem área, sem EUI');
});

test('Elegibilidade: cadastro, dados medidos, 95% de leituras válidas e de dias com dados', () => {
  assert.deepEqual(motivosInelegivel(base(), 30), []);
  assert.ok(motivosInelegivel(base({ areaM2: null }), 30).includes('Área útil não cadastrada'));
  assert.ok(motivosInelegivel(base({ ocupantes: 0 }), 30).includes('Ocupação não cadastrada'));
  assert.ok(motivosInelegivel(base({ leituras: { total: 100, validas: 90, falhas: 10 } }), 30).includes('Leituras válidas abaixo de 95%'));
  assert.ok(motivosInelegivel(base({ diasComDados: { energia: 30, agua: 20 } }), 30).includes('Menos de 95% dos dias com dados'));
  assert.ok(motivosInelegivel(base({ aguaM3: null }), 30).includes('Sem água medida no período'));
});

test('Índice: o melhor elegível tem 100; quem não é elegível fica sem nota e com o motivo', () => {
  const r = pontuar([base({ nome: 'A' }), base({ nome: 'B', energiaKwh: 600, aguaM3: 120 }), base({ nome: 'C', areaM2: null })], 30);
  const [a, b, c] = r;
  assert.equal(a.indice, 100);
  assert.equal(a.posicao, 1);
  assert.ok(Math.abs(b.indice - 50) < 1e-9, 'o dobro do consumo vale metade');
  assert.equal(c.indice, null);
  assert.equal(c.posicao, null);
  assert.ok(c.motivos.length > 0);
});

test('Índice: com um só edifício elegível não há comparação', () => {
  const [a] = pontuar([base()], 30);
  assert.equal(a.indice, null);
  assert.match(a.motivos[0], /dois edifícios/);
});
