import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Reconstrução da hora das leituras sem hora (services/horaService.js). A conta em si fica na
// função telemetria_reconstroi_horas do banco; aqui se confere o controle dos pendentes.
const restam = new Map([['dev-1', 0], ['dev-2', 4]]);
const chamadas = [];
let invalidacoes = 0;
let fechamentosRecalculados = 0;
const diasRecalculados = [];
const diasPorDispositivo = new Map();
mock.module('../repositories/telemetriaRepository.js', { namedExports: {
  dispositivosSemHora: async () => ['dev-2'],
  reconstruirHoras: async id => { chamadas.push(id); return { atualizadas: id === 'dev-1' ? 12 : 0, restam: restam.get(id) ?? 0, dias_afetados: diasPorDispositivo.get(id) ?? [] }; },
} });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => { invalidacoes++; } } });
mock.module('../services/comparacaoService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/fechamentoService.js', { namedExports: {
  recalcularRecentes: async () => { fechamentosRecalculados++; },
  recalcularDias: async dias => { diasRecalculados.push(...dias); },
} });
const { marcarPendentes, processarPendentes, estadoHoras } = await import('../services/horaService.js');

test('confere os marcados e os pendentes do banco; quem não tem mais nada à espera sai da lista', async () => {
  marcarPendentes(['dev-1']);
  await processarPendentes();
  assert.deepEqual(chamadas.sort(), ['dev-1', 'dev-2']);
  assert.equal(estadoHoras.atualizadas, 12);
  assert.equal(estadoHoras.pendentes, 1, 'dev-2 ainda espera um boot posterior com hora');
  assert.equal(invalidacoes, 1, 'leituras mudaram de horário: cache do painel invalidado');
  assert.equal(fechamentosRecalculados, 1, 'leituras reconstruídas atualizam os fechamentos recentes');
});

test('dev-2 continua sendo conferido até a hora chegar', async () => {
  chamadas.length = 0;
  restam.set('dev-2', 0);
  await processarPendentes();
  assert.deepEqual(chamadas, ['dev-2']);
  assert.equal(estadoHoras.pendentes, 0);
  assert.equal(invalidacoes, 1, 'nada mudou de horário: cache mantido');
  assert.equal(fechamentosRecalculados, 1, 'sem alteração de hora, não há recálculo de fechamentos');
});

test('reconstrução: recalcula os dias exatos informados pelo banco', async () => {
  chamadas.length = 0;
  diasPorDispositivo.set('dev-1', ['2026-11-30', '2026-12-01']);
  marcarPendentes(['dev-1']);
  await processarPendentes();
  assert.deepEqual(diasRecalculados, ['2026-11-30', '2026-12-01']);
});
