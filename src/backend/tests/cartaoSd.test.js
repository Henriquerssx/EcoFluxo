import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Aviso de falha do cartão microSD (services/cartaoSdService.js).
const alertas = [];
const emitidos = [];
mock.module('../repositories/alertaRepository.js', { namedExports: {
  listarAbertos: async () => alertas.filter(a => a.status !== 'RESOLVIDO'),
  inserir: async a => { const n = { id: 'al' + (alertas.length + 1), ...a }; alertas.push(n); return n; },
  atualizarSe: async (id, st, campos) => {
    const a = alertas.find(x => x.id === id && x.status === st);
    if (!a) return null;
    Object.assign(a, campos);
    return a;
  },
} });
mock.module('../repositories/ativoRepository.js', { namedExports: {
  listarComLocal: async () => [{ id: 'ativo-1', asset_code: 'BOMBA-01', name: 'Bomba', location_id: 'loc-1', locations: { site_name: 'Prédio A' } }],
} });
mock.module('../services/auditoriaService.js', { namedExports: { auditar: async () => {} } });
mock.module('../services/eventosService.js', { namedExports: { emitir: (t, d) => emitidos.push({ t, d }) } });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });
const bipes = [];
mock.module('../services/motorAlertasService.js', { namedExports: { comandoBipe: async (d, nivel, id) => { bipes.push({ codigo: d.device_code, nivel, id }); return true; } } });
const { tratarEventoSd, validarEventoSd, estabilizacaoSd } = await import('../services/cartaoSdService.js');
const esperar = ms => new Promise(r => setTimeout(r, ms));
const { TIPOS_AVISO } = await import('../models/alerta.js');

const ingestao = { dispositivoPorCodigo: async c => (c === 'esp32-bancada-01' ? { id: 'dev-1', asset_id: null, location_id: 'loc-1' } : null) };
const origem = { propriedade: 'predio-01', ativo: 'bancada-01' };

test('falha abre um único aviso de Atenção; o retido repetido não duplica', async () => {
  const falha = { device_id: 'esp32-bancada-01', estado: 'falha', motivo: 'ausente', uptime_s: 120 };
  const a = await tratarEventoSd(origem, falha, ingestao);
  assert.equal(a.tipo_medicao, 'cartao_sd');
  assert.equal(a.severity, 'Atenção');
  assert.equal(a.asset_id, 'ativo-1', 'sem ativo próprio: ativo do mesmo local');
  await tratarEventoSd(origem, falha, ingestao);
  assert.equal(alertas.length, 1);
  assert.ok(emitidos.some(e => e.t === 'sd'));
  assert.ok(TIPOS_AVISO.includes('cartao_sd'), 'aviso: não escalona para Crítico nem acende o LED');
  // O bipe sai por import dinâmico: espera chegar (até 1 s), sem depender da velocidade do Node.
  for (let i = 0; i < 100 && !bipes.length; i++) await esperar(10);
  assert.deepEqual(bipes, [{ codigo: 'esp32-bancada-01', nivel: 'atencao', id: a.id }], 'aviso sonoro (grupos de 2 bipes), uma vez só');
});

test('cartão oscilando (ok e falha seguidos) mantém um único aviso aberto', async () => {
  estabilizacaoSd.ms = 60;
  const ok = { device_id: 'esp32-bancada-01', estado: 'ok', uptime_s: 300 };
  const falha = { device_id: 'esp32-bancada-01', estado: 'falha', motivo: 'ausente', uptime_s: 310 };
  for (let i = 0; i < 3; i++) {
    await tratarEventoSd(origem, ok, ingestao);
    await esperar(20);
    await tratarEventoSd(origem, falha, ingestao);
  }
  await esperar(100);
  assert.equal(alertas.length, 1, 'nenhum aviso novo');
  assert.equal(alertas[0].status, 'PENDENTE', 'a falha antes do prazo cancela a resolução');
});

test('"ok" estável pelo prazo resolve o aviso aberto', async () => {
  await tratarEventoSd(origem, { device_id: 'esp32-bancada-01', estado: 'ok', uptime_s: 300 }, ingestao);
  assert.equal(alertas[0].status, 'PENDENTE', 'ainda dentro do prazo');
  await esperar(120);
  assert.equal(alertas[0].status, 'RESOLVIDO');
  assert.ok(alertas[0].resolved_at);
});

test('"ok" sem aviso aberto não agenda nada; a falha seguinte abre um aviso novo', async () => {
  const ok = { device_id: 'esp32-bancada-01', estado: 'ok', uptime_s: 900 };
  await tratarEventoSd(origem, ok, ingestao);
  const n = alertas.length;
  await tratarEventoSd(origem, { device_id: 'esp32-bancada-01', estado: 'falha', motivo: 'abrir', uptime_s: 910 }, ingestao);
  assert.equal(alertas.length, n + 1);
  assert.equal(alertas.at(-1).status, 'PENDENTE');
  await esperar(120);
  assert.equal(alertas.at(-1).status, 'PENDENTE', 'nenhuma resolução pendente do "ok" anterior');
  alertas.at(-1).status = 'RESOLVIDO';   // limpa para o teste seguinte
});

test('evento inválido ou de dispositivo não cadastrado é ignorado', async () => {
  assert.equal(validarEventoSd({ device_id: 'x', estado: 'falha', motivo: 'outro' }).ok, false);
  assert.equal(validarEventoSd({ device_id: 'x', estado: 'talvez' }).ok, false);
  const n = alertas.length;
  assert.equal(await tratarEventoSd(origem, { device_id: 'outro', estado: 'falha', motivo: 'abrir' }, ingestao), null);
  assert.equal(alertas.length, n);
});
