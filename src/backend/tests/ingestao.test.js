// Ingestão com repositórios simulados: origem pelo tópico, backlog sem hora fora dos alertas,
// lote com linha inválida e colisão de chave com outro valor.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const D = { id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'a1', location_id: 'l1', topico_mqtt: null };
const estado = { inseridas: [], alertas: [], existentes: [], falhar: null, boots: [] };
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => [D], registrarContato: async () => {} } });
mock.module('../repositories/ativoRepository.js', {
  namedExports: { listarComLocal: async () => [{ id: 'a1', asset_type: 'HVAC', location_id: 'l1' }], registrarComunicacao: async () => {} },
});
mock.module('../repositories/telemetriaRepository.js', {
  namedExports: {
    inserirLote: async linhas => {
      if (estado.falhar) { const r = estado.falhar(linhas); if (r) throw r; }
      const novas = linhas.filter(l => !estado.existentes.some(e => e.sensor_id === l.sensor_id && e.boot_id === l.boot_id && e.amostra === l.amostra && e.tipo_medicao === l.tipo_medicao));
      estado.inseridas.push(...novas);
      return novas.map((l, i) => ({ id: i + 1, ...l }));
    },
    registrarBoots: async b => { if (b.some(x => x.boot_id > 2147483647)) throw Object.assign(new Error('out of range'), { codigo: '22003' }); estado.boots.push(...b); },
    existentesPorChave: async () => estado.existentes,
  },
});
mock.module('../services/motorAlertasService.js', { namedExports: { avaliarLeituras: async l => { estado.alertas.push(...l); }, limiaresAtuais: async () => [] } });
mock.module('../services/eventosService.js', { namedExports: { emitir: () => {} } });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/comparacaoService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/syncService.js', { namedExports: { responderSync: async () => null } });
mock.module('../services/cartaoSdService.js', { namedExports: { tratarEventoSd: async () => null } });
mock.module('../services/horaService.js', { namedExports: { marcarPendentes: () => {} } });
const ing = await import('../services/ingestaoService.js');

const TOPICO = 'jll/predio-01/bancada-01';
let amostra = 0;
const leitura = (o = {}) => ({
  device_id: 'esp32-bancada-01', sensor_id: 'AHT10', timestamp_coleta: '2026-11-30T12:00:00-03:00', tipo_medicao: 'temperatura_ambiente',
  valor: 24, unidade: 'C', status: 'STATUS_NORMAL', amostra: ++amostra, boot_id: 9, uptime_s: 1000, hora_valida: true, ...o,
});
const publicar = (o, topico = TOPICO + '/telemetria') => ing.receberMensagem(topico, Buffer.from(JSON.stringify(o)));
const limpar = () => { estado.inseridas = []; estado.alertas = []; estado.existentes = []; estado.falhar = null; };

test('Origem: o device_id fica preso ao primeiro tópico; outro tópico é ignorado', async () => {
  limpar();
  publicar(leitura());
  publicar(leitura(), 'jll/outro-predio/x/telemetria');
  await ing.descarregar();
  assert.equal(estado.inseridas.length, 1);
  assert.equal(ing.estadoIngestao.topicoIncorreto, 1);
  assert.equal(ing.origemConfere('esp32-bancada-01', 'jll/outro-predio/x'), false);
  assert.equal(ing.origemConfere('esp32-bancada-01', TOPICO), true);
  // Com devices.topico_mqtt cadastrado, vale o cadastro.
  assert.equal(ing.origemConfere('esp32-bancada-01', TOPICO, { topico_mqtt: 'jll/predio-02/y' }), false);
});

test('Alertas: leitura sem hora do backlog (boot anterior) não vai para o motor; a ao vivo vai', async () => {
  limpar();
  ing.receberMensagem(TOPICO + '/sync/pedido', Buffer.from(JSON.stringify({ device_id: 'esp32-bancada-01', boot_id: 12 })));
  publicar(leitura({ boot_id: 12, uptime_s: 500, hora_valida: false, timestamp_coleta: '' }));   // ao vivo, sem NTP
  publicar(leitura({ boot_id: 10, uptime_s: 900, hora_valida: false, timestamp_coleta: '' }));   // backlog do cartão
  await ing.descarregar();
  assert.equal(estado.inseridas.length, 2);
  assert.deepEqual(estado.alertas.map(l => l.boot_id), [12]);
});

test('Lote com uma linha recusada pelo banco: grava as outras e separa só a inválida', async () => {
  limpar();
  const antes = ing.estadoIngestao.invalidas;
  estado.falhar = linhas => (linhas.some(l => l.valor === 999) ? Object.assign(new Error('check'), { codigo: '23514' }) : null);
  publicar(leitura({ valor: 21 }));
  publicar(leitura({ valor: 999 }));
  publicar(leitura({ valor: 22 }));
  await ing.descarregar();
  assert.deepEqual(estado.inseridas.map(l => l.valor), [21, 22]);
  assert.equal(ing.estadoIngestao.invalidas - antes, 1);
  assert.equal(ing.tamanhoFila(), 0, 'a fila não ficou travada');
});

test('Banco fora da versão (42P10): o lote volta para a fila, nada é descartado', async () => {
  limpar();
  estado.falhar = () => Object.assign(new Error('there is no unique or exclusion constraint matching the ON CONFLICT specification'), { codigo: '42P10' });
  publicar(leitura());
  await ing.descarregar();
  assert.equal(ing.tamanhoFila(), 1);
  estado.falhar = null;
  await ing.descarregar();
  assert.equal(ing.tamanhoFila(), 0);
  assert.equal(estado.inseridas.length, 1);
});

test('Chave repetida com outro valor é registrada como conflito; reenvio igual, não', async () => {
  limpar();
  const antes = ing.estadoIngestao.conflitos;
  const igual = leitura({ valor: 30, uptime_s: 50 }), diferente = leitura({ valor: 31, uptime_s: 60 });
  estado.existentes = [
    { device_id: 'd1', sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', boot_id: 9, amostra: igual.amostra, valor: '30', uptime_s: 50 },
    { device_id: 'd1', sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', boot_id: 9, amostra: diferente.amostra, valor: '99', uptime_s: 7 },
  ];
  publicar(igual);
  publicar(diferente);
  await ing.descarregar();
  await new Promise(r => setTimeout(r, 10));
  assert.equal(ing.estadoIngestao.conflitos - antes, 1);
  assert.equal(ing.estadoIngestao.ultimosConflitos.at(-1).gravado.valor, 99);
});

test('Validação: boot_id fora da faixa do INTEGER é recusado antes de chegar ao banco', async () => {
  limpar();
  const antes = ing.estadoIngestao.rejeitadas;
  publicar(leitura({ boot_id: 3000000000, tipo_medicao: 'motivo_reinicio', valor: 1 }));
  publicar(leitura({ amostra: 2 ** 60 }));
  await ing.descarregar();
  assert.equal(ing.estadoIngestao.rejeitadas - antes, 2);
  assert.equal(ing.tamanhoFila(), 0, 'a fila não ficou travada');
});

test('Motivo do reinício publicado pela RAM (cartão em falha) registra o boot e não vira leitura', async () => {
  limpar();
  estado.boots = [];
  // Formato do firmware sem cartão: primeira mensagem do boot, com o motivo (4 = panic) e a amostra do ciclo.
  publicar(leitura({ boot_id: 31, tipo_medicao: 'motivo_reinicio', valor: 4, unidade: 'cod', hora_valida: false, timestamp_coleta: '' }));
  publicar(leitura({ boot_id: 31 }));
  await ing.descarregar();
  assert.deepEqual(estado.boots, [{ device_id: 'd1', boot_id: 31, motivo: 4 }]);
  assert.deepEqual(estado.inseridas.map(l => l.tipo_medicao), ['temperatura_ambiente']);
});

test('sync/pedido de outro tópico não muda o boot em curso do dispositivo', async () => {
  limpar();
  ing.receberMensagem(TOPICO + '/sync/pedido', Buffer.from(JSON.stringify({ device_id: 'esp32-bancada-01', boot_id: 20 })));
  ing.receberMensagem('jll/x/y/sync/pedido', Buffer.from(JSON.stringify({ device_id: 'esp32-bancada-01', boot_id: 999 })));
  publicar(leitura({ boot_id: 20, uptime_s: 100, hora_valida: false, timestamp_coleta: '' }));
  await ing.descarregar();
  assert.deepEqual(estado.alertas.map(l => l.boot_id), [20], 'a leitura ao vivo do boot 20 continua gerando alerta');
});
