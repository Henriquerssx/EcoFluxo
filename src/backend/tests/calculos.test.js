import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraKwh, paraM3, consumoPorIntervalo, somarSeries, variacaoPercentual, rotuloHora, fronteirasHorarias, diaLocal, disponibilidade, completarInicio } from '../services/calculos.js';

test('converte energia e volume para as unidades do painel', () => {
  assert.equal(paraKwh(1500, 'Wh'), 1.5);
  assert.equal(paraKwh(2, 'kWh'), 2);
  assert.equal(paraKwh(1, 'A'), null);
  assert.equal(paraM3(250, 'L'), 0.25);
  assert.equal(paraM3(3, 'm³'), 3);
});

test('consumo por intervalo usa a diferença do acumulado e ignora quedas e lacunas', () => {
  assert.deepEqual(consumoPorIntervalo([10, 12, 15]), [2, 3]);
  assert.deepEqual(consumoPorIntervalo([null, 5, 9]), [0, 4]);   // dispositivo começou no meio
  assert.deepEqual(consumoPorIntervalo([10, 3, 4]), [3, 1]);     // reinício: o contador recomeçou do zero e já tem 3
  assert.deepEqual(consumoPorIntervalo([10, 9.9, 10.5]).map(v => +v.toFixed(6)), [0, 0.6]); // queda pequena (ruído): zero
  // Caso real (03/12): TUF-2000M zerado no medidor de 1.611,386 m³ para 0; no fim da hora, 1,58 m³.
  assert.deepEqual(consumoPorIntervalo([1610.915, 1.58], ['TUF-2000M', 'TUF-2000M'], [60]), [1.58]);
  assert.deepEqual(consumoPorIntervalo([1610.915, 80], ['TUF-2000M', 'TUF-2000M'], [60]), [0]);   // reinício com salto impossível
});

test('soma as séries de vários dispositivos', () => {
  assert.deepEqual(somarSeries([[1, 2], [3, 4]], 2), [4, 6]);
});

test('variação percentual', () => {
  assert.equal(variacaoPercentual(90, 100), -10);
  assert.equal(variacaoPercentual(5, 0), null);
});

test('rótulos no fuso de Brasília', () => {
  const t = new Date('2026-11-18T15:30:00Z');   // 12:30 em BRT
  assert.equal(rotuloHora(t, 'America/Sao_Paulo'), '12h');
});

test('fronteiras das últimas 24 h alinhadas ao relógio, com a hora atual por último', () => {
  const agora = new Date('2026-11-18T12:40:00Z'), f = fronteirasHorarias(agora);
  assert.equal(f.length, 25);
  assert.equal(f[24].getTime(), agora.getTime(), 'termina agora');
  assert.equal(f[23].toISOString(), '2026-11-18T12:00:00.000Z', 'hora atual começa no minuto 00');
  assert.equal(f[0].toISOString(), '2026-11-17T13:00:00.000Z', '23 horas cheias antes da hora atual');
  for (let i = 0; i < 23; i++) assert.equal(f[i + 1] - f[i], 3600000);
});

test('dia local no fuso de Brasília', () => {
  assert.equal(diaLocal(new Date('2026-11-18T02:00:00Z'), 'America/Sao_Paulo'), '2026-11-17');
});

test('disponibilidade conta só os ativos com comunicação', () => {
  assert.equal(disponibilidade(['normal', 'critico', 'desconectado', 'atencao']), 75);
  assert.equal(disponibilidade([]), null);
});

test('aparelho que começou a medir no meio da hora conta o consumo desde a primeira leitura', () => {
  const f = [new Date('2026-11-18T13:00:00Z'), new Date('2026-11-18T14:00:00Z'), new Date('2026-11-18T14:30:00Z')];
  // Sem leitura antes das 14h; a primeira foi às 14h10 (0,1 kWh) e às 14h30 o acumulado era 0,4 kWh.
  const valores = [null, null, 0.4];
  const completos = completarInicio(valores, f, { valor: 0.1, em: new Date('2026-11-18T14:10:00Z') });
  assert.deepEqual(completos, [null, 0.1, 0.4]);
  assert.ok(Math.abs(consumoPorIntervalo(completos)[1] - 0.3) < 1e-9);
  assert.deepEqual(completarInicio([1, 2, 3], f, { valor: 0, em: f[0] }), [1, 2, 3], 'série completa não muda');
  assert.deepEqual(completarInicio(valores, f, null), valores);
});
