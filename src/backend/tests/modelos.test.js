import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarTelemetria, paraLinha, itensDoLote } from '../models/telemetria.js';
import { estadoDeComunicacao, estadoDoAtivo, heartbeatDe, siteDoAtivo } from '../models/ativo.js';

// Payload no formato publicado pelo firmware (telemetria.h).
const exemplo = () => ({
  device_id: 'esp32-bancada-01', sensor_id: 'AHT10', timestamp_coleta: '2026-11-18T10:00:00-03:00',
  tipo_medicao: 'temperatura_ambiente', valor: 24.3, unidade: 'C', status: 'STATUS_NORMAL',
  pulsos: 0, amostra: 125, boot_id: 3, uptime_s: 40, hora_valida: true,
});

test('aceita o payload do firmware', () => {
  assert.equal(validarTelemetria(exemplo()).ok, true);
});

test('recusa payload sem campo obrigatório, com status inválido ou valor nulo', () => {
  const sem = exemplo(); delete sem.sensor_id;
  assert.match(validarTelemetria(sem).erro, /sensor_id/);
  assert.equal(validarTelemetria({ ...exemplo(), status: 'OK' }).ok, false);
  assert.equal(validarTelemetria({ ...exemplo(), valor: null }).ok, false);
  assert.equal(validarTelemetria('abc').ok, false);
});

test('exige amostra e boot_id (chave única da tabela)', () => {
  const sem = exemplo(); delete sem.amostra;
  assert.match(validarTelemetria(sem).erro, /amostra/);
  assert.match(validarTelemetria({ ...exemplo(), boot_id: null }).erro, /boot_id/);
  assert.equal(validarTelemetria({ ...exemplo(), boot_id: 0 }).ok, true, 'boot_id 0: cartão não lido');
});

test('valor 0 com falha (NaN no firmware) é aceito', () => {
  assert.equal(validarTelemetria({ ...exemplo(), valor: 0, status: 'STATUS_SENSOR_FAULT' }).ok, true);
});

test('lote do backlog vira payloads individuais válidos', () => {
  const lote = {
    device_id: 'esp32-bancada-01', sensor_id: 'AHT10',
    colunas: ['amostra', 'boot_id', 'uptime_s', 'timestamp_coleta', 'hora_valida', 'tipo_medicao', 'valor', 'unidade', 'status', 'pulsos'],
    linhas: [
      [125, 3, 40, '2026-11-18T10:00:00-03:00', 1, 'temperatura_ambiente', 24.3, 'C', 'STATUS_NORMAL', 0],
      [126, 3, 50, '', 0, 'temperatura_ambiente', 0, 'C', 'STATUS_SENSOR_FAULT', 0],
      [127, 3, 60, '', 0, 'temperatura_ambiente', 'x', 'C', 'STATUS_NORMAL', 0],
    ],
  };
  const r = itensDoLote(lote);
  assert.equal(r.ok, true);
  assert.equal(r.itens.length, 3);
  assert.equal(r.itens[0].hora_valida, true);
  assert.equal(r.itens[1].hora_valida, false);
  assert.deepEqual(r.itens.map(i => validarTelemetria(i).ok), [true, true, false], 'linha inválida descarta só ela');
  assert.equal(itensDoLote({ ...lote, colunas: ['amostra'] }).ok, false);
  assert.equal(itensDoLote({ ...lote, linhas: 'x' }).ok, false);
});

test('converte em linha da tabela telemetry', () => {
  const l = paraLinha(exemplo(), { id: 'dev-uuid', asset_id: 'asset-uuid' }, new Date('2026-11-18T13:00:05Z'));
  assert.equal(l.device_id, 'dev-uuid');
  assert.equal(l.asset_id, 'asset-uuid');
  assert.equal(l.recorded_at, '2026-11-18T13:00:00.000Z');
  assert.equal(l.hora_valida, true);
  assert.equal(l.hora_origem, 'dispositivo');
});

test('sem hora sincronizada, usa a hora da recepção até a reconstrução', () => {
  const p = { ...exemplo(), timestamp_coleta: '', hora_valida: false };
  const recebido = new Date('2026-11-18T13:00:05Z');
  const l = paraLinha(p, { id: 'd', asset_id: null }, recebido);
  assert.equal(l.recorded_at, recebido.toISOString());
  assert.equal(l.hora_valida, false);
  assert.equal(l.hora_origem, 'recepcao');
});

test('comunicação: Desconectado após 3 ciclos sem leitura (RF07)', () => {
  const agora = Date.parse('2026-11-18T13:00:00Z');
  const hb = heartbeatDe({ sampling_interval_s: 10 }, 3, 90);
  assert.equal(hb, 30, '3 ciclos de 10 s');
  assert.equal(heartbeatDe({ sampling_interval_s: null }, 3, 90), 90, 'sem ciclo cadastrado usa o padrão');
  assert.equal(estadoDeComunicacao('2026-11-18T12:59:40Z', agora, hb), 'conectado');
  assert.equal(estadoDeComunicacao('2026-11-18T12:59:00Z', agora, hb), 'desconectado');
  assert.equal(estadoDeComunicacao(null, agora, hb), 'desconectado');
});

test('edifício do ativo', () => {
  assert.equal(siteDoAtivo({ locations: { building_name: 'Inteli' } }), 'Inteli');
  assert.equal(siteDoAtivo(undefined), 'Sem edifício');
});

test('estado do ativo: comunicação e alertas gravados na tabela', () => {
  const agora = Date.parse('2026-11-18T13:00:00Z');
  const ativo = { last_communication_at: '2026-11-18T12:59:50Z' };
  assert.equal(estadoDoAtivo(ativo, [], agora, 30), 'normal');
  assert.equal(estadoDoAtivo(ativo, [{ status: 'PENDENTE', severity: 'Atenção' }], agora, 30), 'atencao');
  assert.equal(estadoDoAtivo(ativo, [{ status: 'CONFIRMADO', severity: 'Crítico' }], agora, 30), 'critico');
  assert.equal(estadoDoAtivo(ativo, [{ status: 'RESOLVIDO', severity: 'Crítico' }], agora, 30), 'normal');
  assert.equal(estadoDoAtivo({ last_communication_at: '2026-11-18T12:50:00Z' }, [], agora, 30), 'desconectado');
});
