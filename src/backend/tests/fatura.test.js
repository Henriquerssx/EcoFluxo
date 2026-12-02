// Validação automática de faturas (models/fatura.js e services/faturaService.js): fórmulas, limites de
// alerta (tarifa abusiva, consumo cobrado acima do medido), medição incompleta e validação dos dados.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

let consumo = null;
mock.module('../services/comparacaoService.js', { namedExports: { consumoNoPeriodo: async () => consumo } });
const { avaliarFatura, esquemaFatura, intervaloDaFatura } = await import('../models/fatura.js');
const { validarFatura } = await import('../services/faturaService.js');

const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' != ' + b);

test('Fórmulas: tarifa efetiva, desvio da tarifa, valor esperado, desvio do consumo e excedente', () => {
  const r = avaliarFatura({ tipo: 'energia', quantidade: 1100, valor: 1100, tarifaContratada: 0.8, medido: 1000, cobertura: 1 });
  perto(r.tarifaEfetiva, 1);              // 1100 / 1100
  perto(r.desvioTarifa, 0.25);            // (1 - 0,8) / 0,8
  perto(r.valorEsperado, 880);            // 1100 x 0,8
  perto(r.desvioConsumo, 0.1);            // (1100 - 1000) / 1000
  perto(r.excedente, 100);                // (1100 - 1000) x 1
  assert.equal(r.unidade, 'kWh');
  assert.equal(r.formulas.length, 5);
});

test('Tarifa: até 15% sem alerta, acima de 15% Atenção, acima de 30% Crítico (abusiva)', () => {
  const nivel = valor => avaliarFatura({ tipo: 'energia', quantidade: 100, valor, tarifaContratada: 1, medido: 100, cobertura: 1 }).alertas.find(a => a.codigo.startsWith('tarifa'))?.nivel ?? null;
  assert.equal(nivel(110), null);
  assert.equal(nivel(120), 'atencao');
  assert.equal(nivel(140), 'critico');
  const r = avaliarFatura({ tipo: 'energia', quantidade: 100, valor: 140, tarifaContratada: 1, medido: 100, cobertura: 1 });
  assert.equal(r.situacao, 'divergente');
  assert.match(r.alertas[0].titulo, /Tarifa abusiva/);
});

test('Consumo: cobrado 10% acima é Atenção, 20% acima é Crítico, abaixo é Aviso', () => {
  const nivel = quantidade => avaliarFatura({ tipo: 'agua', quantidade, valor: quantidade * 10, tarifaContratada: 10, medido: 100, cobertura: 1 }).alertas.find(a => a.codigo.startsWith('consumo'))?.nivel ?? null;
  assert.equal(nivel(105), null);
  assert.equal(nivel(115), 'atencao');
  assert.equal(nivel(125), 'critico');
  assert.equal(nivel(80), 'aviso');
  const ok = avaliarFatura({ tipo: 'agua', quantidade: 102, valor: 1020, tarifaContratada: 10, medido: 100, cobertura: 1 });
  assert.equal(ok.situacao, 'consistente');
  assert.deepEqual(ok.alertas, []);
  assert.equal(ok.unidade, 'm³');
});

test('Medição com menos de 75% dos dias não condena a fatura: inconclusiva, sem alerta de consumo', () => {
  const r = avaliarFatura({ tipo: 'energia', quantidade: 500, valor: 400, tarifaContratada: 0.8, medido: 100, cobertura: 0.5 });
  assert.equal(r.desvioConsumo, null);
  assert.equal(r.situacao, 'inconclusiva');
  assert.ok(r.alertas.some(a => a.codigo === 'medicao-incompleta' && a.nivel === 'aviso'));
  assert.ok(!r.alertas.some(a => a.codigo === 'consumo-acima'));
});

test('Sem tarifa contratada: avisa e não acusa tarifa abusiva', () => {
  const r = avaliarFatura({ tipo: 'energia', quantidade: 100, valor: 999, medido: 100, cobertura: 1 });
  assert.equal(r.desvioTarifa, null);
  assert.ok(r.alertas.some(a => a.codigo === 'sem-tarifa'));
  assert.equal(r.situacao, 'inconclusiva');
});

test('Dados da fatura: valores positivos, tipo e datas; período de até 92 dias e já iniciado', () => {
  assert.equal(esquemaFatura.safeParse({ edificio: 'X', tipo: 'gas', inicio: '2026-11-01', fim: '2026-11-30', quantidade: 1, valor: 1 }).success, false);
  assert.equal(esquemaFatura.safeParse({ edificio: 'X', tipo: 'energia', inicio: '2026-11-01', fim: '2026-11-30', quantidade: -1, valor: 1 }).success, false);
  const ok = esquemaFatura.safeParse({ edificio: 'X', tipo: 'energia', inicio: '2026-11-01', fim: '2026-11-30', quantidade: '1200', valor: '980,5'.replace(',', '.'), tarifaContratada: '' });
  assert.equal(ok.success, true);
  assert.equal(ok.data.tarifaContratada, null);
  const agora = Date.parse('2026-12-01T12:00:00-03:00');
  assert.equal(intervaloDaFatura('2026-11-01', '2026-11-30', agora).dias, 30);
  assert.ok(intervaloDaFatura('2026-11-30', '2026-11-01', agora).erro);
  assert.ok(intervaloDaFatura('2026-01-01', '2026-11-30', agora).erro, 'mais de 92 dias');
  assert.ok(intervaloDaFatura('2027-01-01', '2027-01-10', agora).erro, 'ainda não começou');
  assert.ok(intervaloDaFatura('2026-11-15', '2026-12-14', agora).fim.getTime() <= agora, 'fim limitado a agora');
});

test('Serviço: usa o consumo medido do edifício no período; edifício inexistente responde 404', async () => {
  const agora = Date.parse('2026-12-01T12:00:00-03:00');
  consumo = { dias: 30, dispositivos: 1, energiaKwh: 1000, aguaM3: 20, diasComDados: { energia: 30, agua: 30 } };
  const r = await validarFatura({ edificio: 'Bancada de testes', tipo: 'energia', inicio: '2026-11-01', fim: '2026-11-30', quantidade: 1300, valor: 1300, tarifaContratada: 1 }, agora);
  perto(r.desvioConsumo, 0.3);
  assert.equal(r.situacao, 'divergente');
  assert.equal(r.origemTarifa, 'informada');
  assert.equal(r.diasComDados, 30);
  consumo = null;
  await assert.rejects(() => validarFatura({ edificio: 'Outro', tipo: 'agua', inicio: '2026-11-01', fim: '2026-11-30', quantidade: 10, valor: 100 }, agora), e => e.status === 404);
  await assert.rejects(() => validarFatura({ edificio: 'X', tipo: 'agua' }, agora), e => e.status === 400);
});

test('Só avisos (cobrado abaixo do medido): "consistente, com observação", nunca o selo de consistente', () => {
  const r = avaliarFatura({ tipo: 'energia', quantidade: 50, valor: 50, tarifaContratada: 1, medido: 100, cobertura: 1 });
  assert.equal(r.situacao, 'observacao');
  assert.ok(r.alertas.every(a => a.nivel === 'aviso'));
});

test('Data inexistente no calendário é recusada', () => {
  const agora = Date.parse('2026-12-01T12:00:00-03:00');
  assert.match(intervaloDaFatura('2026-02-31', '2026-03-10', agora).erro, /inexistente/);
  assert.equal(intervaloDaFatura('2024-02-29', '2024-03-10', agora).erro, undefined, '29/02 de ano bissexto vale');
});

test('Sem tarifa informada, usa a referência do Inteli e o alerta diz isso', async () => {
  const agora = Date.parse('2026-12-01T12:00:00-03:00');
  consumo = { dias: 30, dispositivos: 1, energiaKwh: 1000, aguaM3: 20, diasComDados: { energia: 30, agua: 30 } };
  const r = await validarFatura({ edificio: 'Bancada de testes', tipo: 'energia', inicio: '2026-11-01', fim: '2026-11-30', quantidade: 1000, valor: 1300 }, agora);
  assert.equal(r.tarifaContratada, 1.025);
  assert.equal(r.origemTarifa, 'referencia');
  assert.match(r.alertas.find(a => a.codigo.startsWith('tarifa')).titulo, /Tarifa .* acima da referência do Inteli$/);
});

test('Sem tarifa do contrato, tarifa muito acima da referência do Inteli fica em Atenção, sem "abusiva" nem contestação', async () => {
  const agora = Date.parse('2026-12-01T12:00:00-03:00');
  consumo = { dias: 30, dispositivos: 1, energiaKwh: 1000, aguaM3: 20, diasComDados: { energia: 30, agua: 30 } };
  // 2.000 R$ por 1.000 kWh = 2,00 R$/kWh, 95% acima da referência (1,025).
  const r = await validarFatura({ edificio: 'Bancada de testes', tipo: 'energia', inicio: '2026-11-01', fim: '2026-11-30', quantidade: 1000, valor: 2000 }, agora);
  const t = r.alertas.find(a => a.codigo.startsWith('tarifa'));
  assert.equal(t.nivel, 'atencao');
  assert.match(t.titulo, /^Tarifa 95,1% acima da referência do Inteli$/);
  assert.doesNotMatch(t.titulo + t.detalhe, /abusiva|Contestar|contestar com/);
  assert.equal(r.situacao, 'conferir');
  // Com a tarifa do contrato informada, o mesmo valor é tarifa abusiva (Crítico).
  const c = await validarFatura({ edificio: 'Bancada de testes', tipo: 'energia', inicio: '2026-11-01', fim: '2026-11-30', quantidade: 1000, valor: 2000, tarifaContratada: 1.025 }, agora);
  assert.equal(c.alertas.find(a => a.codigo.startsWith('tarifa')).codigo, 'tarifa-abusiva');
});
