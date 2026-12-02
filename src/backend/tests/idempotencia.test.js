// Idempotência das ações enviadas pelo PWA (services/idempotenciaService.js): mesma chave, mesmo
// usuário e mesma rota executam uma vez só; erro não fica guardado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { umaVez, chaveDoPedido, conferirAutor, CHAVE_TTL_MS, _chaves } from '../services/idempotenciaService.js';

test('Mesma chave executa uma vez; reenvio devolve o mesmo resultado marcado como repetido', async () => {
  let execucoes = 0;
  const acao = async () => { execucoes++; return { situacao: 'CONFIRMADO' }; };
  const a = await umaVez('chave-0001-aaaa', 'u1|atendimento|al1', acao);
  const b = await umaVez('chave-0001-aaaa', 'u1|atendimento|al1', acao);
  assert.equal(execucoes, 1);
  assert.deepEqual([a.repetido, b.repetido], [false, true]);
  assert.deepEqual(b.resultado, { situacao: 'CONFIRMADO' });
});

test('Pedidos simultâneos com a mesma chave aguardam o mesmo processamento', async () => {
  let execucoes = 0;
  const acao = () => new Promise(r => { execucoes++; setTimeout(() => r({ ok: 1 }), 20); });
  const [x, y] = await Promise.all([umaVez('chave-0002-bbbb', 'u1|resolver|al1', acao), umaVez('chave-0002-bbbb', 'u1|resolver|al1', acao)]);
  assert.equal(execucoes, 1);
  assert.deepEqual([x.resultado, y.resultado], [{ ok: 1 }, { ok: 1 }]);
});

test('A chave vale por usuário e rota; sem chave executa sempre; erro libera nova tentativa', async () => {
  let n = 0;
  const acao = async () => ({ n: ++n });
  await umaVez('chave-0003-cccc', 'u1|atendimento|al9', acao);
  await umaVez('chave-0003-cccc', 'u2|atendimento|al9', acao);
  await umaVez(null, 'u1|atendimento|al9', acao);
  await umaVez(null, 'u1|atendimento|al9', acao);
  assert.equal(n, 4);
  let tentativas = 0;
  const falha = async () => { tentativas++; if (tentativas === 1) throw Object.assign(new Error('rede'), { status: 503 }); return { ok: true }; };
  await assert.rejects(umaVez('chave-0004-dddd', 'u1|resolver|al9', falha));
  assert.deepEqual((await umaVez('chave-0004-dddd', 'u1|resolver|al9', falha)).resultado, { ok: true });
});

test('Chaves antigas expiram e o formato do cabeçalho é validado', async () => {
  const t0 = Date.now();
  await umaVez('chave-0005-eeee', 'u1|x|y', async () => ({ v: 1 }), t0);
  const depois = await umaVez('chave-0005-eeee', 'u1|x|y', async () => ({ v: 2 }), t0 + CHAVE_TTL_MS + 1);
  assert.deepEqual(depois, { resultado: { v: 2 }, repetido: false }, 'depois do prazo, executa de novo (o estado do alerta ainda protege)');
  assert.equal(chaveDoPedido({ get: () => '7f0c2c2e-6a40-4b1e-9d57-3e3c1c2b1a00' }), '7f0c2c2e-6a40-4b1e-9d57-3e3c1c2b1a00');
  assert.equal(chaveDoPedido({ get: () => 'curta' }), null);
  assert.equal(chaveDoPedido({ get: () => "x'; drop table--" }), null);
  assert.equal(chaveDoPedido({ get: () => undefined }), null);
  assert.ok(_chaves.size > 0);
});

test('Conta que criou a ação offline: só ela envia (outra conta recebe 409 CONTA_DIFERENTE, sem executar)', () => {
  const pedido = autor => ({ usuario: { id: 'u-tecnico-a' }, get: n => (n === 'X-EcoFluxo-Autor' ? autor : undefined) });
  assert.doesNotThrow(() => conferirAutor(pedido(undefined)), 'sem o cabeçalho (ação feita online): segue normal');
  assert.doesNotThrow(() => conferirAutor(pedido('u-tecnico-a')), 'mesma conta: segue');
  assert.throws(() => conferirAutor(pedido('u-tecnico-b')), e => e.status === 409 && e.codigo === 'CONTA_DIFERENTE');
  assert.throws(() => conferirAutor(pedido("x'; drop--")), e => e.codigo === 'CONTA_DIFERENTE', 'formato inválido também é recusado');
});
