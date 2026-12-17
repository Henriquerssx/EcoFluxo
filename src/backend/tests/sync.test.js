import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Sincronização do envio a partir do cartão (services/syncService.js).
const consultas = [];
const publicados = [];
const estado = { boot_id: 7, sensores: { AHT10: { ultima: 1240, faltam: [[150, 160]] } } };
mock.module('../repositories/telemetriaRepository.js', { namedExports: {
  estadoSincronizacao: async (id, apos) => { consultas.push({ id, apos }); return estado; },
} });
mock.module('../services/mqttService.js', { namedExports: { publicar: (t, m, op) => { publicados.push({ t, m, op }); return true; } } });
const { responderSync, validarPedido } = await import('../services/syncService.js');

const ingestao = (fila = () => false) => ({
  dispositivoPorCodigo: async c => (c === 'esp32-bancada-01' ? { id: 'dev-uuid' } : null),
  filaTemDoDispositivo: fila,
});
const semEspera = { maxMs: 20, passoMs: 5 };

test('responde no tópico do pedido com o estado do banco', async () => {
  consultas.length = 0; publicados.length = 0;
  const r = await responderSync('jll/predio-01/bancada-01', { device_id: 'esp32-bancada-01', boot_id: 3 }, ingestao(), semEspera);
  assert.deepEqual(r, estado);
  assert.deepEqual(consultas, [{ id: 'dev-uuid', apos: {} }]);
  assert.equal(publicados[0].t, 'jll/predio-01/bancada-01/sync/resposta');
  assert.deepEqual(publicados[0].m, estado);
});

test('repassa "apos" e recusa pedido inválido ou de dispositivo não cadastrado', async () => {
  consultas.length = 0; publicados.length = 0;
  await responderSync('jll/p/a', { device_id: 'esp32-bancada-01', apos: { AHT10: 160 } }, ingestao(), semEspera);
  assert.deepEqual(consultas[0].apos, { AHT10: 160 });
  assert.equal(await responderSync('jll/p/a', { device_id: 'outro' }, ingestao(), semEspera), null);
  assert.equal(validarPedido({ device_id: 'x', apos: { AHT10: -1 } }).ok, false);
  assert.equal(validarPedido([]).ok, false);
  assert.equal(publicados.length, 1);
});

test('espera a fila do dispositivo esvaziar, com prazo', async () => {
  let n = 0;
  const r = await responderSync('jll/p/a', { device_id: 'esp32-bancada-01' }, ingestao(() => ++n < 3), semEspera);
  assert.ok(r);
  assert.equal(n, 3);
  const sempre = await responderSync('jll/p/a', { device_id: 'esp32-bancada-01' }, ingestao(() => true), semEspera);
  assert.ok(sempre, 'responde mesmo com a fila cheia depois do prazo');
});

test('devolve o "pedido" do firmware na resposta sem retain (o ESP32 descarta resposta retida ou de outro pedido)', async () => {
  publicados.length = 0;
  const r = await responderSync('jll/p/a', { device_id: 'esp32-bancada-01', boot_id: 3, pedido: 123456789 }, ingestao(), semEspera);
  assert.equal(r.pedido, 123456789);
  assert.equal(publicados[0].m.pedido, 123456789);
  assert.deepEqual(publicados[0].op, { retain: false });
  assert.deepEqual(publicados[0].m.sensores, estado.sensores);
  assert.equal(validarPedido({ device_id: 'x', pedido: -1 }).ok, false);
  assert.equal(validarPedido({ device_id: 'x', pedido: 2 ** 32 }).ok, false);
  assert.equal(validarPedido({ device_id: 'x', pedido: '1' }).ok, false);
});
