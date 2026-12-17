// Ingestão com repositórios simulados: origem pelo tópico, backlog sem hora fora dos alertas,
// lote com linha inválida, colisão de chave, validação RF06/RN08, limites físicos e fila RAM.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const D = { id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'a1', location_id: 'l1', topico_mqtt: null };
const HVAC = { id: 'a1', asset_type: 'HVAC', location_id: 'l1' };
const estado = { inseridas: [], alertas: [], existentes: [], falhar: null, limiares: [], boots: [] };
const diasRecalculados = [];
// Banco: só os repositórios simulados abaixo (a camada do sensor de água não consulta o Supabase real).
mock.module('../database/supabase.js', { namedExports: { supabase: null, bancoAusente: ['teste'], exigirBanco: () => { throw new Error('sem banco nos testes'); }, verificar: x => x.data } });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => [D], registrarContato: async () => {} } });
mock.module('../repositories/ativoRepository.js', {
  namedExports: { listarComLocal: async () => [HVAC], registrarComunicacao: async () => {} },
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
mock.module('../services/motorAlertasService.js', {
  namedExports: {
    // Replica o contrato real do motor (RF06/RN08): só avalia leituras com STATUS_NORMAL.
    avaliarLeituras: async l => { estado.alertas.push(...l.filter(x => x.status === 'STATUS_NORMAL')); },
    limiaresAtuais: async () => estado.limiares,
  },
});
const emitidos = [];
mock.module('../services/eventosService.js', { namedExports: { emitir: (tipo, dados) => { emitidos.push({ tipo, dados }); } } });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/comparacaoService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/fechamentoService.js', { namedExports: {
  recalcularDias: async dias => { diasRecalculados.push(...dias); return dias; }, diaBrt: d => new Date(d.getTime() - 3 * 3600000).toISOString().slice(0, 10),
} });
mock.module('../services/syncService.js', { namedExports: { responderSync: async () => null } });
mock.module('../services/cartaoSdService.js', { namedExports: { tratarEventoSd: async () => null } });
mock.module('../services/horaService.js', { namedExports: { marcarPendentes: () => {} } });
const auditados = [];
mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => { auditados.push(e); return Promise.resolve(); } } });
const ing = await import('../services/ingestaoService.js');
const { avaliar, limiaresPara } = await import('../models/regrasAlerta.js');

const TOPICO = 'jll/predio-01/bancada-01';
let amostra = 0;
const leitura = (o = {}) => ({
  device_id: 'esp32-bancada-01', sensor_id: 'AHT10', timestamp_coleta: '2026-11-30T12:00:00-03:00', tipo_medicao: 'temperatura_ambiente',
  valor: 24, unidade: 'C', status: 'STATUS_NORMAL', amostra: ++amostra, boot_id: 9, uptime_s: 1000, hora_valida: true, ...o,
});
const publicar = (o, topico = TOPICO + '/telemetria') => ing.receberMensagem(topico, Buffer.from(JSON.stringify(o)));
const limpar = () => { estado.inseridas = []; estado.alertas = []; estado.existentes = []; estado.falhar = null; estado.limiares = []; diasRecalculados.length = 0; };

test('Fechamento diário: leitura nova com data de dia encerrado solicita recálculo daquele dia', async () => {
  limpar();
  const recordedAt = new Date(Date.now() - 48 * 3600000).toISOString();
  publicar(leitura({ timestamp_coleta: recordedAt }));
  await ing.descarregar();
  const dia = new Date(Date.parse(recordedAt) - 3 * 3600000).toISOString().slice(0, 10);
  assert.ok(diasRecalculados.includes(dia));
});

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

test('evento/buzzer: repassa o modo ao painel; modo inválido é rejeitado e outro tópico é ignorado', () => {
  const buzzer = () => emitidos.filter(e => e.tipo === 'buzzer').map(e => e.dados);
  emitidos.length = 0;
  const rejAntes = ing.estadoIngestao.rejeitadas;
  publicar({ device_id: 'esp32-bancada-01', modo: 'continuo', uptime_s: 1234 }, TOPICO + '/evento/buzzer');
  publicar({ device_id: 'esp32-bancada-01', modo: 'aviso', uptime_s: 1240 }, TOPICO + '/evento/buzzer');
  publicar({ device_id: 'esp32-bancada-01', modo: 'tocando' }, TOPICO + '/evento/buzzer');
  publicar({ device_id: 'esp32-bancada-01', modo: 'desligado' }, 'jll/outro-predio/x/evento/buzzer');
  assert.deepEqual(buzzer().map(d => [d.ativo, d.modo, d.uptime_s]), [['bancada-01', 'continuo', 1234], ['bancada-01', 'aviso', 1240]]);
  assert.equal(ing.estadoIngestao.rejeitadas - rejAntes, 1, 'modo desconhecido conta como rejeitada');
});

test('evento/botao: toque válido vai ao painel e fica como último toque; inválido e de outro tópico, não', async () => {
  const { ultimoToque, _reiniciar } = await import('../services/botaoService.js');
  _reiniciar();
  const botao = () => emitidos.filter(e => e.tipo === 'botao').map(e => e.dados);
  emitidos.length = 0;
  const rejAntes = ing.estadoIngestao.rejeitadas;
  const toque = (o = {}) => ({ device_id: 'esp32-bancada-01', evento: 'botao', acionamento: 3, tela: 2, total_telas: 9, timestamp_coleta: '2026-12-15T10:00:00-03:00', hora_valida: true, uptime_s: 120, ...o });
  publicar(toque(), TOPICO + '/evento/botao');
  publicar(toque({ acionamento: 0 }), TOPICO + '/evento/botao');            // contador começa em 1
  publicar(toque({ tela: 10 }), TOPICO + '/evento/botao');                 // tela além do total
  publicar(toque({ device_id: 7 }), TOPICO + '/evento/botao');             // device_id não é texto
  publicar(toque({ tela: 0 }), TOPICO + '/evento/botao');                  // com telas, a numeração começa em 1
  publicar(toque({ tela: 1, total_telas: 0 }), TOPICO + '/evento/botao');  // sem telas, só tela 0
  publicar(toque({ acionamento: 4, propriedade: 'invasor' }), 'jll/outro-predio/x/evento/botao');   // tópico de outro dispositivo
  ing.receberMensagem(TOPICO + '/evento/botao', Buffer.from('{quebrado'));
  assert.deepEqual(botao().map(d => [d.propriedade, d.ativo, d.dispositivo, d.acionamento, d.tela, d.totalTelas]),
    [['predio-01', 'bancada-01', 'esp32-bancada-01', 3, 2, 9]]);
  assert.equal(ing.estadoIngestao.rejeitadas - rejAntes, 6, 'cinco payloads fora do formato e um JSON quebrado');
  const ultimo = ultimoToque('esp32-bancada-01');
  assert.equal(ultimo.acionamento, 3);
  assert.equal(ultimo.horaColeta, '2026-12-15T10:00:00-03:00');
  // Sem hora válida no aparelho, a hora da coleta não é exibida (fica a hora de chegada, "em").
  publicar(toque({ acionamento: 5, hora_valida: false }), TOPICO + '/evento/botao');
  assert.equal(ultimoToque('esp32-bancada-01').acionamento, 5);
  assert.equal(ultimoToque('esp32-bancada-01').horaColeta, null);
  assert.ok(ultimoToque('esp32-bancada-01').em);
  // Antes do primeiro ciclo o display não tem telas: tela 0 de 0 é aceita e chega ao painel assim.
  publicar(toque({ acionamento: 6, tela: 0, total_telas: 0 }), TOPICO + '/evento/botao');
  assert.deepEqual([ultimoToque('esp32-bancada-01').tela, ultimoToque('esp32-bancada-01').totalTelas], [0, 0]);
});

test('RF06: rejeita JSON malformado, payload incompleto, status inválido e valor não numérico sem gravar', async () => {
  limpar();
  const rejAntes = ing.estadoIngestao.rejeitadas;
  ing.receberMensagem(TOPICO + '/telemetria', Buffer.from('{json-quebrado'));
  publicar(leitura({ status: 'OK' }));
  publicar(leitura({ valor: null }));
  const semCampo = leitura();
  delete semCampo.sensor_id;
  publicar(semCampo);

  assert.equal(ing.estadoIngestao.rejeitadas - rejAntes, 4);
  assert.equal(ing.tamanhoFila(), 0);
  await ing.descarregar();
  assert.equal(estado.inseridas.length, 0);
  assert.equal(estado.alertas.length, 0);
});

test('RF06/RN08: leitura fisicamente impossível vira STATUS_SENSOR_FAULT, persiste para auditoria e não dispara alerta', async () => {
  limpar();
  const espAntes = ing.estadoIngestao.espurias;
  // Firmware envia STATUS_NORMAL, mas valores violam LIMITES_FISICOS (AHT10: -40..85 C, 0..100 %, SCT-013: 0..100 A).
  publicar(leitura({ tipo_medicao: 'temperatura_ambiente', valor: 150, status: 'STATUS_NORMAL' }));
  publicar(leitura({ tipo_medicao: 'umidade_relativa', valor: 135, unidade: '%', status: 'STATUS_NORMAL' }));
  publicar(leitura({ sensor_id: 'SCT-013', tipo_medicao: 'corrente_rms', valor: 450, unidade: 'A', status: 'STATUS_NORMAL' }));

  await ing.descarregar();

  assert.equal(ing.estadoIngestao.espurias - espAntes, 3);
  assert.equal(estado.inseridas.length, 3, 'registros brutos preservados na tabela telemetry para auditoria');
  assert.ok(estado.inseridas.every(l => l.status === 'STATUS_SENSOR_FAULT'), 'todas remarcadas como STATUS_SENSOR_FAULT');
  assert.deepEqual(estado.inseridas.map(l => l.valor), [150, 135, 450], 'valor bruto preservado para auditoria técnica');
  assert.equal(estado.alertas.length, 0, 'nenhuma leitura espúria entra no motor de alertas operacionais');
});

test('RF06/RN08: limites físicos customizados de asset_thresholds prevalecem sobre o padrão na ingestão', async () => {
  limpar();
  estado.limiares = [
    { asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', min_physical_limit: 5, max_physical_limit: 45, attention_threshold: null, critical_threshold: null },
  ];
  publicar(leitura({ valor: 52, status: 'STATUS_NORMAL' }));
  await ing.descarregar();

  assert.equal(estado.inseridas.length, 1);
  assert.equal(estado.inseridas[0].status, 'STATUS_SENSOR_FAULT', '52 °C está acima do teto físico cadastrado (45 °C)');
  assert.equal(estado.alertas.length, 0);
});

test('RF06/RF08: diferencia anomalia operacional plausível (gera alerta) de falha já sinalizada pelo firmware (só auditoria)', async () => {
  limpar();
  // 31 °C é fisicamente plausível (-40..85 °C) e viola limiar crítico de HVAC (>= 30 °C).
  publicar(leitura({ valor: 31, status: 'STATUS_NORMAL' }));
  // Sensor desconectado já marcado pelo firmware com STATUS_SENSOR_FAULT.
  publicar(leitura({ valor: 0, status: 'STATUS_SENSOR_FAULT' }));

  await ing.descarregar();

  assert.equal(estado.inseridas.length, 2);
  assert.equal(estado.inseridas[0].status, 'STATUS_NORMAL');
  assert.equal(estado.inseridas[1].status, 'STATUS_SENSOR_FAULT');
  assert.equal(estado.alertas.length, 1, 'somente a anomalia real plausível segue para o motor de alertas');
  assert.equal(estado.alertas[0].valor, 31);
  assert.equal(avaliar(estado.alertas[0].valor, limiaresPara(HVAC, 'temperatura_ambiente')).severidade, 'Crítico');
});

test('RF02: telemetria de dispositivo não cadastrado é descartada com registro em naoCadastrados', async () => {
  limpar();
  publicar(leitura({ device_id: 'esp32-intruso-99' }));
  await ing.descarregar();

  assert.equal(estado.inseridas.length, 0);
  assert.ok(ing.estadoIngestao.naoCadastrados.includes('esp32-intruso-99'));
});

test('Engenharia (RM-ODP) / RNF05: se o banco falhar, o lote retorna ao início da fila em memória na mesma ordem', async () => {
  limpar();
  estado.falhar = () => new Error('banco indisponível');
  const l1 = leitura({ valor: 23.1 });
  const l2 = leitura({ valor: 23.2 });
  publicar(l1);
  publicar(l2);

  await ing.descarregar();
  assert.equal(estado.inseridas.length, 0);
  assert.equal(ing.tamanhoFila(), 2, 'lote devolvido à fila RAM');
  assert.match(ing.estadoIngestao.ultimoErro, /banco indisponível/);

  // Quando o banco retorna, o próximo ciclo persiste em ordem cronológica.
  estado.falhar = null;
  await ing.descarregar();
  assert.equal(ing.tamanhoFila(), 0);
  assert.deepEqual(estado.inseridas.map(l => l.amostra), [l1.amostra, l2.amostra]);
});

test('evento/comando: descarte de comandos no ESP32 vai para a auditoria; inválido ou de outro tópico, não', () => {
  auditados.length = 0;
  const rejAntes = ing.estadoIngestao.rejeitadas;
  publicar({ device_id: 'esp32-bancada-01', descartados: 2, total: 5, uptime_s: 300 }, TOPICO + '/evento/comando');
  publicar({ device_id: 'esp32-bancada-01', descartados: 0 }, TOPICO + '/evento/comando');
  publicar({ device_id: 'esp32-bancada-01', descartados: 1 }, 'jll/outro-predio/x/evento/comando');
  assert.equal(auditados.length, 1);
  assert.equal(auditados[0].acao, 'comando_descartado');
  assert.deepEqual(auditados[0].detalhes, { device_id: 'esp32-bancada-01', descartados: 2, total: 5, uptime_s: 300 });
  assert.equal(ing.estadoIngestao.rejeitadas - rejAntes, 1, 'quantidade inválida conta como rejeitada');
});

test('evento/comando: preserva motivo e origem válidos na auditoria e ignora valores inválidos', () => {
  auditados.length = 0;
  publicar({ device_id: 'esp32-bancada-01', descartados: 1, total: 6, motivo: 'comando_expirado', origem: 'buzzer', uptime_s: 310 }, TOPICO + '/evento/comando');
  publicar({ device_id: 'esp32-bancada-01', descartados: 1, total: 7, motivo: 'INVÁLIDO!!', origem: 'inexistente', uptime_s: 320 }, TOPICO + '/evento/comando');
  assert.equal(auditados.length, 2);
  assert.deepEqual(auditados[0].detalhes, { device_id: 'esp32-bancada-01', descartados: 1, total: 6, uptime_s: 310, motivo: 'comando_expirado', origem: 'buzzer' });
  assert.deepEqual(auditados[1].detalhes, { device_id: 'esp32-bancada-01', descartados: 1, total: 7, uptime_s: 320 });
});
