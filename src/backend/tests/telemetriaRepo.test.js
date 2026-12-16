// Repositório de telemetria (RF03, RF06, RN08, RNF01): comprova desduplicação idempotente
// no upsert (uq_telemetry_dedup), exclusão de hora provisória e exclusão de STATUS_SENSOR_FAULT.
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let chamadas;
beforeEach(() => { chamadas = []; });

function criarBuilder(tabela) {
  const reg = { tabela, op: null, args: null, eqs: [], neqs: [], lte: null, gt: null, gte: null, order: null, limit: null };
  chamadas.push(reg);
  const b = {
    upsert: (linhas, opts) => { reg.op = 'upsert'; reg.args = { linhas, opts }; return b; },
    select: (cols, opts) => { reg.select = { cols, opts }; return b; },
    eq: (k, v) => { reg.eqs.push([k, v]); return b; },
    neq: (k, v) => { reg.neqs.push([k, v]); return b; },
    in: (k, v) => { reg.in = [k, v]; (reg.ins ??= []).push([k, v]); return b; },
    range: (de, ate) => { reg.range = [de, ate]; return b; },
    lte: (k, v) => { reg.lte = [k, v]; return b; },
    gt: (k, v) => { reg.gt = [k, v]; return b; },
    gte: (k, v) => { reg.gte = [k, v]; return b; },
    order: (k, o) => { reg.order = [k, o]; return b; },
    limit: n => { reg.limit = n; return b; },
    then: (res) => {
      if (reg.op === 'upsert') return Promise.resolve({ data: reg.args.linhas, error: null }).then(res);
      if (reg.select?.opts?.count === 'exact') {
        const ehFalha = reg.eqs.some(([k, v]) => k === 'status' && v === 'STATUS_SENSOR_FAULT');
        const ehNormal = reg.eqs.some(([k, v]) => k === 'status' && v === 'STATUS_NORMAL');
        return Promise.resolve({ count: ehFalha ? 2 : ehNormal ? 8 : 10, error: null }).then(res);
      }
      return Promise.resolve({ data: [{ valor: 120, unidade: 'Wh', recorded_at: '2026-11-30T14:00:00Z' }], error: null }).then(res);
    },
  };
  return b;
}

mock.module('../database/supabase.js', {
  namedExports: {
    exigirBanco: () => ({ from: tabela => criarBuilder(tabela) }),
    verificar: r => r.data,
  },
});

const repo = await import('../repositories/telemetriaRepository.js');

test('RF03/RNF05: inserirLote usa upsert idempotente na chave uq_telemetry_dedup com ignoreDuplicates', async () => {
  const linhas = [{ device_id: 'd1', sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', valor: 25, unidade: 'C', status: 'STATUS_NORMAL', recorded_at: '2026-11-30T14:00:00Z', boot_id: 1, amostra: 5 }];
  const gravadas = await repo.inserirLote(linhas);
  assert.equal(gravadas.length, 1);
  assert.equal(chamadas[0].tabela, 'telemetry');
  assert.equal(chamadas[0].op, 'upsert');
  assert.deepEqual(chamadas[0].args.opts, {
    onConflict: 'device_id,sensor_id,amostra,boot_id,tipo_medicao',
    ignoreDuplicates: true,
  });
});

test('RF06/RN08/RNF01: ultimoValorAte e primeiroValorDesde filtram STATUS_NORMAL e ignoram hora provisória de recepção', async () => {
  await repo.ultimoValorAte('d1', 'energia_acumulada', '2026-11-30T15:00:00Z');
  await repo.primeiroValorDesde('d1', 'volume_acumulado', '2026-11-30T14:00:00Z');

  assert.equal(chamadas.length, 2);
  for (const c of chamadas) {
    assert.equal(c.tabela, 'telemetry');
    assert.ok(
      c.eqs.some(([k, v]) => k === 'status' && v === 'STATUS_NORMAL'),
      'consulta de consumo deve excluir STATUS_SENSOR_FAULT',
    );
    assert.ok(
      c.neqs.some(([k, v]) => k === 'hora_origem' && v === 'recepcao'),
      'consulta de consumo deve aguardar reconstrução da hora de leituras sem NTP',
    );
  }
});

test('RF06/RN08: diagnosticoMedicao contabiliza falhas STATUS_SENSOR_FAULT separadamente para auditoria', async () => {
  const d = await repo.diagnosticoMedicao(['d1'], 'energia_acumulada', '2026-11-29T15:00:00Z');
  assert.equal(d.leituras, 10);
  assert.equal(d.falhas, 2);
  assert.ok(chamadas.some(c => c.eqs.some(([k, v]) => k === 'status' && v === 'STATUS_SENSOR_FAULT')));
  assert.ok(chamadas.some(c => c.eqs.some(([k, v]) => k === 'status' && v === 'STATUS_NORMAL')));
});

test('Vibração: série só com leituras válidas dos ativos, paginada e em ordem cronológica; últimas por ativo e medição', async () => {
  assert.deepEqual(await repo.leiturasValidasDosAtivos([], 'vibracao_rms', '2026-11-30T14:00:00Z', 2000), []);
  const serie = await repo.leiturasValidasDosAtivos(['ar'], 'vibracao_rms', '2026-11-30T14:00:00Z', 2000);
  assert.equal(serie.length, 1);
  const c = chamadas[0];
  assert.deepEqual(c.ins, [['asset_id', ['ar']]]);
  assert.ok(c.eqs.some(([k, v]) => k === 'status' && v === 'STATUS_NORMAL'), 'falha de sensor fica fora da série (RN08)');
  assert.ok(c.eqs.some(([k, v]) => k === 'tipo_medicao' && v === 'vibracao_rms'));
  assert.deepEqual(c.gte, ['recorded_at', '2026-11-30T14:00:00Z']);
  assert.deepEqual(c.range, [0, 999]);
  chamadas = [];
  await repo.ultimasDosAtivosDe(['ar'], ['vibracao_rms', 'vibracao_rms_x'], 40);
  assert.deepEqual(chamadas[0].ins, [['asset_id', ['ar']], ['tipo_medicao', ['vibracao_rms', 'vibracao_rms_x']]]);
  assert.equal(chamadas[0].limit, 40);
});
