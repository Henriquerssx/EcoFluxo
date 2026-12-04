// Relatório de entrega dos testes de longa duração (1 h enviando sem falhas; 24 h sem internet).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analisarEntrega } from '../models/entrega.js';

const T0 = Date.parse('2026-12-03T13:00:00Z');
const de = new Date(T0), ate = new Date(T0 + 3600000);
const iso = ms => new Date(ms).toISOString();

/** n ciclos de 10 s de um sensor com as medições informadas, a partir da amostra inicial. */
function ciclos(sensor, medicoes, n, { amostra = 1, boot = 7, pular = [], semMedicao = {}, falha = [], atraso = {} } = {}) {
  const linhas = [];
  let t = T0 + 2000;
  for (let i = 0; i < n; i++) {
    t += 10000 + (atraso[amostra + i] ?? 0);
    if (pular.includes(amostra + i)) continue;
    for (const m of medicoes) {
      if (semMedicao[amostra + i] === m) continue;
      linhas.push({ sensor_id: sensor, tipo_medicao: m, amostra: amostra + i, boot_id: boot, status: falha.includes(amostra + i) ? 'STATUS_SENSOR_FAULT' : 'STATUS_NORMAL', recorded_at: iso(t) });
    }
  }
  return linhas;
}
const ENERGIA = ['corrente_rms', 'tensao_rms', 'potencia_ativa', 'energia_acumulada'];

test('1 h sem falhas: 360 ciclos de cada sensor, sem buraco, sem reinício: aprovado', () => {
  const r = analisarEntrega([...ciclos('SCT-013+ZMPT101B', ENERGIA, 359), ...ciclos('AHT10', ['temperatura_ambiente', 'umidade_relativa'], 359)], { de, ate });
  assert.equal(r.esperados, 360);
  assert.equal(r.aprovado, true, JSON.stringify(r.criterios));
  const e = r.sensores.find(s => s.sensor === 'SCT-013+ZMPT101B');
  assert.deepEqual([e.ciclos, e.medicoesPorCiclo, e.faltando, e.incompletos, e.maiorIntervaloS], [359, 4, 0, 0, 10]);
  assert.ok(e.entrega >= 0.99);
});

test('Ciclos perdidos, medição faltando no ciclo, reinício e intervalo longo reprovam e aparecem no relatório', () => {
  const linhas = [
    ...ciclos('SCT-013+ZMPT101B', ENERGIA, 200, { pular: [50, 51, 52], semMedicao: { 80: 'tensao_rms' }, falha: [90], atraso: { 120: 60000 } }),
    ...ciclos('SCT-013+ZMPT101B', ENERGIA, 100, { amostra: 260, boot: 8 }),   // reiniciou
  ];
  const r = analisarEntrega(linhas, { de, ate });
  const e = r.sensores[0];
  assert.deepEqual(e.lacunas, [{ boot: 7, de: 50, ate: 52 }]);
  assert.equal(e.faltando, 3);
  assert.equal(e.incompletos, 1);
  assert.equal(e.falhasDeSensor, 4);   // falha de sensor não é falha de envio, mas fica no relatório
  assert.ok(e.maiorIntervaloS >= 70);
  assert.equal(r.reinicios, 1);
  assert.equal(r.aprovado, false);
  const falhou = r.criterios.filter(c => !c.ok).map(c => c.criterio);
  assert.ok(falhou.includes('Nenhum ciclo faltando na numeração'));
  assert.ok(falhou.includes('Nenhum ciclo incompleto'));
  assert.ok(falhou.includes('Sem reinício do aparelho'));
  assert.ok(falhou.some(c => /intervalo/.test(c)));
});

test('Sem leituras no período: reprovado (não passa em branco)', () => {
  const r = analisarEntrega([], { de, ate });
  assert.equal(r.aprovado, false);
  assert.equal(r.criterios[0].ok, false);
});
