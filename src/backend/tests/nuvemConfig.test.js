import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverRede, resolverTrustProxy } from '../config/index.js';

test('resolverTrustProxy mantém padrão local, é case-insensitive e impede true irrestrito', () => {
  assert.equal(resolverTrustProxy(''), 'loopback, linklocal, uniquelocal');
  assert.equal(resolverTrustProxy('1'), 1);
  assert.equal(resolverTrustProxy('2'), 2);
  assert.equal(resolverTrustProxy('true'), 1);
  assert.equal(resolverTrustProxy('TRUE'), 1);
  assert.equal(resolverTrustProxy('True'), 1);
  assert.equal(resolverTrustProxy('false'), false);
  assert.equal(resolverTrustProxy('FALSE'), false);
  assert.equal(resolverTrustProxy('0'), false);
  assert.equal(resolverTrustProxy('loopback'), 'loopback');
});

test('resolverRede aceita PORT do provedor em nuvem (Render) e faz bind em 0.0.0.0', () => {
  const nuvem = resolverRede({ PORT: '10000', TRUST_PROXY: '1' });
  assert.equal(nuvem.porta, 10000);
  assert.equal(nuvem.host, '0.0.0.0');
  assert.equal(nuvem.trustProxy, 1);
});

test('resolverRede prioriza PORTA explícita sobre PORT e mantém padrão local sem variáveis', () => {
  const docker = resolverRede({ PORTA: '3000', PORT: '10000', HOST: '0.0.0.0' });
  assert.equal(docker.porta, 3000);
  assert.equal(docker.host, '0.0.0.0');
  assert.equal(docker.trustProxy, 'loopback, linklocal, uniquelocal');

  const local = resolverRede({});
  assert.equal(local.porta, 3000);
  assert.equal(local.host, '127.0.0.1');
  assert.equal(local.trustProxy, 'loopback, linklocal, uniquelocal');
});
