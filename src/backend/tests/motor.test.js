// Motor de alertas (RF08) com o banco, o broker e o painel simulados.
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const AGORA = Date.now();
const iso = ms => new Date(ms).toISOString();
const loc = { id: 'l1', name: 'Laboratório', building_name: 'Bancada de testes' };
const hvac = { id: 'ar', asset_code: 'HVAC-01', name: 'Ar-condicionado', asset_type: 'HVAC', specialty: 'climatizacao', location_id: 'l1', locations: loc, is_tier_1: true };
const quadro = { id: 'q', asset_code: 'QUADRO-01', name: 'Caixa de energia', asset_type: 'QUADRO_ELETRICO', specialty: 'eletrica', location_id: 'l1', locations: loc };
const disp = { id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'ar', location_id: 'l1', sampling_interval_s: 10, last_ping: iso(AGORA - 40000), is_active: true };

let estado;
beforeEach(() => { estado = { ultimo: null, inseridos: [], atualizados: [], auditados: [], eventos: [], publicados: [], limiares: [], pendentes: [], abertos: [] }; });

mock.module('../repositories/alertaRepository.js', {
  namedExports: {
    ultimoDoPar: async () => estado.ultimo,
    inserir: async a => { estado.inseridos.push(a); return { ...a, id: 'novo-' + estado.inseridos.length }; },
    atualizarSe: async (id, st, campos) => { estado.atualizados.push({ id, st, campos }); return { id, ...campos }; },
    listarLimiares: async () => estado.limiares,
    pendentesAntesDe: async () => estado.pendentes,
    listarAbertos: async () => estado.abertos,
  },
});
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => [disp] } });
mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => [hvac, quadro] } });
mock.module('../services/eventosService.js', { namedExports: { emitir: (t, d) => estado.eventos.push({ t, d }) } });
mock.module('../services/auditoriaService.js', { namedExports: { auditar: async (req, e) => { estado.auditados.push(e); } } });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/mqttService.js', { namedExports: { publicar: (topico, msg, op) => { estado.publicados.push({ topico, msg, op }); return true; } } });
const motor = await import('../services/motorAlertasService.js');
// Tópico do dispositivo como a ingestão aprende da primeira mensagem (services/prefixoMqttService.js).
const prefixos = await import('../services/prefixoMqttService.js');
prefixos.aprenderTopico(disp.device_code, 'jll/predio-01/bancada-01');
const cadastro = { ativosPorId: new Map([['ar', hvac], ['q', quadro]]), porId: new Map([['d1', disp]]) };
const leitura = (tipo, valor, extra = {}) => ({ id: Math.floor(Math.random() * 1e6), device_id: 'd1', asset_id: 'ar', tipo_medicao: tipo, valor, unidade: 'C', status: 'STATUS_NORMAL', recorded_at: iso(AGORA - 5000), ...extra });

test('Leitura fora do limite cria o alerta, audita, avisa o painel e acende o LED (retido no broker)', async () => {
  motor.recarregarLimiares();
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 28)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 1);
  assert.equal(estado.inseridos[0].severity, 'Atenção');
  assert.equal(estado.auditados[0].acao, 'ALERT_CREATED');
  assert.deepEqual([estado.eventos[0].d.evento, estado.eventos[0].d.tipo, estado.eventos[0].d.predio], ['novo', 'alerta', 'Bancada de testes']);
  await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(estado.publicados, [
    { topico: 'jll/predio-01/bancada-01/comando', msg: { comando: 'led_alerta', acao: 'ligar' }, op: { retain: true } },
  ], 'alerta em Atenção acende o LED sem ligar o buzzer');
});

test('No lote, vale a leitura mais extrema (e a crítica antes da de atenção)', async () => {
  motor.recarregarLimiares();
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 27.5), leitura('temperatura_ambiente', 29.4), leitura('temperatura_ambiente', 28)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 1);
  assert.equal(estado.inseridos[0].measured_value, 29.4, 'a mais alta das três de Atenção');
  // Tensão baixa: a mais baixa é a mais grave.
  estado.inseridos = [];
  await motor.avaliarLeituras([leitura('tensao_rms', 112, { asset_id: 'q', unidade: 'V' }), leitura('tensao_rms', 115, { asset_id: 'q', unidade: 'V' })], cadastro, AGORA);
  assert.equal(estado.inseridos[0].measured_value, 112);
  assert.match(estado.inseridos[0].title, /abaixo/);
});

test('Agravamento: alerta aberto em Atenção vira Crítico quando a leitura passa do crítico', async () => {
  estado.ultimo = { id: 'al-1', status: 'PENDENTE', severity: 'Atenção', created_at: iso(AGORA - 60000) };
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 31.2)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 0, 'não abre outro');
  assert.equal(estado.atualizados[0].id, 'al-1');
  assert.equal(estado.atualizados[0].campos.severity, 'Crítico');
  assert.equal(estado.atualizados[0].campos.measured_value, 31.2);
  assert.equal(estado.auditados[0].acao, 'ALERT_ESCALATED');
  assert.equal(estado.eventos[0].d.evento, 'agravado');
  // Aberto e já Crítico: nada muda.
  estado.ultimo = { id: 'al-1', status: 'CONFIRMADO', severity: 'Crítico', created_at: iso(AGORA - 60000) };
  estado.atualizados = [];
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 33)], cadastro, AGORA);
  assert.equal(estado.atualizados.length + estado.inseridos.length, 0);
});

test('Depois de resolvido, nova leitura alta vira alerta após o rearme (2 min)', async () => {
  estado.ultimo = { id: 'al-1', status: 'RESOLVIDO', severity: 'Atenção', created_at: iso(AGORA - 3600000), resolved_at: iso(AGORA - 60000) };
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 28)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 0, 'resolvido há 1 min');
  estado.ultimo.resolved_at = iso(AGORA - 3 * 60000);
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 28)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 1, 'resolvido há 3 min');
});

test('Reenvio do buffer offline (RF03): leitura antiga não dispara alerta nem LED', async () => {
  await new Promise(r => setTimeout(r, 20)); // LED disparado no teste anterior (sem await)
  estado.publicados = [];
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 35, { recorded_at: iso(AGORA - 2 * 3600000) })], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 0);
  assert.equal(estado.publicados.length, 0);
  // Falha de sensor também não.
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 35, { status: 'STATUS_SENSOR_FAULT' })], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 0);
});

test('Escalonamento no prazo do limite (ack_timeout_minutes), sem escalar avisos', async () => {
  estado.limiares = [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', attention_threshold: 27, critical_threshold: 30, ack_timeout_minutes: 10, hysteresis_minutes: 2 }];
  motor.recarregarLimiares();
  estado.pendentes = [
    { id: 'p1', asset_id: 'ar', tipo_medicao: 'temperatura_ambiente', severity: 'Atenção', status: 'PENDENTE', escalated_to_critical: false, title: 'Temperatura alta', created_at: iso(AGORA - 12 * 60000) },
    { id: 'p2', asset_id: 'q', tipo_medicao: 'corrente_rms', severity: 'Atenção', status: 'PENDENTE', escalated_to_critical: false, title: 'Corrente', created_at: iso(AGORA - 12 * 60000) },
    { id: 'p3', asset_id: 'ar', tipo_medicao: 'comunicacao', severity: 'Atenção', status: 'PENDENTE', escalated_to_critical: false, title: 'Sem comunicação', created_at: iso(AGORA - 90 * 60000) },
  ];
  assert.equal(await motor.escalonar(AGORA), 1);
  assert.deepEqual(estado.atualizados.map(a => a.id), ['p1'], 'p1 passou dos 10 min cadastrados; p2 usa o padrão de 30; aviso não escala');
  assert.match(estado.auditados[0].detalhes.motivo, /10 min/);
});

test('Comunicação: abaixo de 1 min o aviso fala em segundos, nunca "0 min"', async () => {
  await motor.verificarComunicacao(AGORA);
  assert.equal(estado.inseridos.length, 1);
  assert.equal(estado.inseridos[0].tipo_medicao, 'comunicacao');
  assert.match(estado.inseridos[0].message, /há 40 s/);
  assert.equal(estado.eventos[0].d.tipo, 'aviso');
});

test('LED: sem tópico aprendido (backend reiniciado), usa MQTT_PREFIXO_PADRAO', async () => {
  prefixos._reiniciar();
  assert.equal(await motor.comandoLed(disp, 'desligar'), true);
  assert.match(estado.publicados.at(-1).topico, /\/comando$/);
  prefixos.aprenderTopico(disp.device_code, 'jll/predio-01/bancada-01');
  assert.equal(await motor.comandoLed({ id: 'x' }, 'ligar'), false, 'dispositivo sem código');
});

test('Aviso de comunicação não acende o LED; aviso aberto não prende o LED aceso', async () => {
  await new Promise(r => setTimeout(r, 20));
  estado.publicados = [];
  await motor.verificarComunicacao(AGORA);
  await new Promise(r => setTimeout(r, 20));
  assert.equal(estado.inseridos.length, 1);
  assert.equal(estado.publicados.length, 0, 'sem "ligar" retido para quando a bancada reconectar');
  estado.abertos = [{ id: 'av', device_id: 'd1', tipo_medicao: 'aviso', status: 'PENDENTE' }, { id: 'cm', device_id: 'd1', tipo_medicao: 'comunicacao', status: 'PENDENTE' }];
  await motor.talvezDesligarLed('d1');
  assert.deepEqual(estado.publicados.at(-1)?.msg, { comando: 'led_alerta', acao: 'desligar' }, 'só avisos abertos: apaga');
  estado.publicados = [];
  estado.abertos.push({ id: 'al', device_id: 'd1', tipo_medicao: 'temperatura_ambiente', status: 'CONFIRMADO' });
  await motor.talvezDesligarLed('d1');
  assert.equal(estado.publicados.length, 0, 'alerta de falha aberto: continua aceso');
});

test('Alerta que já nasceu Crítico não é escalonado de novo', async () => {
  motor.recarregarLimiares();
  estado.pendentes = [{ id: 'c1', asset_id: 'ar', tipo_medicao: 'temperatura_ambiente', severity: 'Crítico', status: 'PENDENTE', escalated_to_critical: false, title: 'Temperatura alta', created_at: iso(AGORA - 90 * 60000) }];
  assert.equal(await motor.escalonar(AGORA), 0);
  assert.equal(estado.auditados.length, 0);
});

test('Aviso de comunicação: resolvido sozinho quando a bancada volta', async () => {
  estado.abertos = [{ id: 'cm', device_id: 'd1', tipo_medicao: 'comunicacao', status: 'PENDENTE' }];
  disp.last_ping = iso(AGORA - 3000);
  await motor.verificarComunicacao(AGORA);
  assert.equal(estado.atualizados[0].id, 'cm');
  assert.equal(estado.atualizados[0].campos.status, 'RESOLVIDO');
  assert.match(estado.atualizados[0].campos.technical_notes, /restabelecida/);
  assert.equal(estado.auditados[0].acao, 'ALERT_RESOLVED');
  assert.equal(estado.eventos[0].d.evento, 'resolvido');
  assert.equal(estado.inseridos.length, 0);
  disp.last_ping = iso(AGORA - 40000);
});

test('Buzzer: alerta Crítico envia ON sem retain (com alerta_id + ts) em /comando/buzzer; agravamento e escalonamento também ligam; resolução envia OFF retido', async () => {
  await new Promise(r => setTimeout(r, 20));
  estado.publicados = [];
  motor.recarregarLimiares();
  // Novo alerta Crítico (temperatura >= 30 C): acende LED (retain) e liga buzzer em tópico próprio (sem retain + alerta_id + ts).
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 31)], cadastro, AGORA);
  await new Promise(r => setTimeout(r, 10));
  assert.equal(estado.publicados.length, 2);
  assert.deepEqual(estado.publicados[0], {
    topico: 'jll/predio-01/bancada-01/comando',
    msg: { comando: 'led_alerta', acao: 'ligar' },
    op: { retain: true },
  });
  const pubCritico = estado.publicados[1];
  assert.equal(pubCritico.topico, 'jll/predio-01/bancada-01/comando/buzzer');
  assert.deepEqual(pubCritico.op, { retain: false });
  assert.equal(pubCritico.msg.comando, 'buzzer');
  assert.equal(pubCritico.msg.acao, 'on');
  assert.equal(pubCritico.msg.alerta_id, 'novo-1');
  assert.ok(Number.isInteger(pubCritico.msg.ts) && pubCritico.msg.ts > 1700000000, 'ts Unix em segundos presente');
  assert.ok(Buffer.byteLength(JSON.stringify(pubCritico.msg)) <= 128, 'payload cabe em MAX_PAYLOAD_COMANDO (128 B)');

  // Agravamento de Atenção para Crítico também liga o buzzer sem retain com o alerta_id agravado e ts.
  estado.publicados = [];
  estado.ultimo = { id: 'al-2', status: 'PENDENTE', severity: 'Atenção', created_at: iso(AGORA - 60000) };
  await motor.avaliarLeituras([leitura('temperatura_ambiente', 32)], cadastro, AGORA);
  await new Promise(r => setTimeout(r, 10));
  const pubAgravado = estado.publicados.at(-1);
  assert.equal(pubAgravado.topico, 'jll/predio-01/bancada-01/comando/buzzer');
  assert.deepEqual(pubAgravado.op, { retain: false });
  assert.deepEqual([pubAgravado.msg.comando, pubAgravado.msg.acao, pubAgravado.msg.alerta_id], ['buzzer', 'on', 'al-2']);
  assert.ok(Number.isInteger(pubAgravado.msg.ts) && pubAgravado.msg.ts > 1700000000);

  // Escalonamento para Crítico liga o buzzer sem retain com o alerta_id escalonado e ts.
  estado.publicados = [];
  estado.limiares = [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', attention_threshold: 27, critical_threshold: 30, ack_timeout_minutes: 10, hysteresis_minutes: 2 }];
  motor.recarregarLimiares();
  estado.pendentes = [{ id: 'p-esc', asset_id: 'ar', device_id: 'd1', tipo_medicao: 'temperatura_ambiente', severity: 'Atenção', status: 'PENDENTE', escalated_to_critical: false, title: 'Temperatura alta', created_at: iso(AGORA - 15 * 60000) }];
  assert.equal(await motor.escalonar(AGORA), 1);
  await new Promise(r => setTimeout(r, 10));
  assert.equal(estado.publicados.length, 1);
  assert.equal(estado.publicados[0].topico, 'jll/predio-01/bancada-01/comando/buzzer');
  assert.deepEqual(estado.publicados[0].op, { retain: false });
  assert.deepEqual([estado.publicados[0].msg.comando, estado.publicados[0].msg.acao, estado.publicados[0].msg.alerta_id], ['buzzer', 'on', 'p-esc']);
  assert.ok(Number.isInteger(estado.publicados[0].msg.ts) && estado.publicados[0].msg.ts > 1700000000);

  // Ainda há alerta Crítico aberto: não desliga o buzzer.
  estado.publicados = [];
  estado.abertos = [{ id: 'c-ab', device_id: 'd1', tipo_medicao: 'temperatura_ambiente', severity: 'Crítico', status: 'CONFIRMADO' }];
  await motor.talvezDesligarBuzzer('d1');
  assert.equal(estado.publicados.length, 0, 'com Crítico aberto, buzzer continua ligado');

  // Só alerta de Atenção (ou aviso) aberto: desliga o buzzer com retain (sem ts: estado persistente).
  estado.abertos = [{ id: 'at-ab', device_id: 'd1', tipo_medicao: 'temperatura_ambiente', severity: 'Atenção', status: 'PENDENTE' }];
  await motor.talvezDesligarBuzzer('d1');
  assert.deepEqual(estado.publicados, [
    { topico: 'jll/predio-01/bancada-01/comando/buzzer', msg: { comando: 'buzzer', acao: 'off' }, op: { retain: true } },
  ]);

  // Validações diretas de comandoBuzzer.
  estado.publicados = [];
  assert.equal(await motor.comandoBuzzer(disp, 'on'), true, 'chamada direta sem alertaId ainda funciona');
  assert.equal(estado.publicados.length, 1);
  assert.equal(estado.publicados[0].topico, 'jll/predio-01/bancada-01/comando/buzzer');
  assert.deepEqual(estado.publicados[0].op, { retain: false });
  assert.deepEqual([estado.publicados[0].msg.comando, estado.publicados[0].msg.acao, estado.publicados[0].msg.alerta_id], ['buzzer', 'on', undefined]);
  assert.ok(Number.isInteger(estado.publicados[0].msg.ts) && estado.publicados[0].msg.ts > 1700000000);
  assert.equal(await motor.comandoBuzzer(disp, 'piscar'), false, 'ação inválida recusada');
  assert.equal(await motor.comandoBuzzer({ id: 'x' }, 'on'), false, 'dispositivo sem código recusado');
});

test('Aviso sonoro de 5 s: grupos de 2 bipes em Atenção e 3 em Crítico, sem retain e com ts (TTL)', async () => {
  estado.publicados = [];
  await motor.comandoBipe(disp, 'atencao', '12345678-1234-1234-1234-1234567890ab');
  await motor.comandoBipe(disp, 'critico');
  // Só as mensagens de bipe: publicações atrasadas de outro teste não entram na conta.
  const bipes = estado.publicados.filter(p => p.msg.acao === 'bipe');
  assert.deepEqual(bipes.map(p => [p.topico.endsWith('/comando/buzzer'), p.msg.vezes, p.op.retain]), [[true, 2, false], [true, 3, false]]);
  assert.equal(bipes[0].msg.alerta_id, '12345678-1234-1234-1234-1234567890ab');
  assert.ok(bipes.every(p => Number.isInteger(p.msg.ts) && p.msg.ts > 1700000000), 'ts Unix presente nos bipes');
  assert.ok(bipes.every(p => Buffer.byteLength(JSON.stringify(p.msg)) <= 128), 'payload com UUID + ts cabe em 128 B');
  assert.equal(await motor.comandoBipe({ id: 'x' }, 'atencao'), false, 'sem device_code não publica');
});

test('Falha de sensor: 3 ciclos seguidos abrem o aviso "Falha no sensor" com aviso sonoro (grupos de 2 bipes); leitura válida resolve', async () => {
  await new Promise(r => setTimeout(r, 20));
  estado.publicados = []; estado.inseridos = []; estado.atualizados = [];
  const falha = (i) => ({ ...leitura('temperatura_ambiente', 0), id: 900 + i, sensor_id: 'AHT10', status: 'STATUS_SENSOR_FAULT' });
  await motor.avaliarLeituras([falha(1)], cadastro, AGORA);
  await motor.avaliarLeituras([falha(2)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 0, 'duas falhas ainda não avisam');
  await motor.avaliarLeituras([falha(3)], cadastro, AGORA);
  for (let i = 0; i < 100 && !estado.publicados.some(p => p.msg.acao === 'bipe'); i++) await new Promise(r => setTimeout(r, 10));
  assert.equal(estado.inseridos.length, 1);
  assert.equal(estado.inseridos[0].tipo_medicao, 'falha_sensor');
  assert.equal(estado.inseridos[0].severity, 'Atenção');
  assert.match(estado.inseridos[0].title, /Falha no sensor AHT10/);
  const bipe = estado.publicados.find(p => p.msg.acao === 'bipe');
  assert.ok(bipe && bipe.msg.vezes === 2 && bipe.op.retain === false, 'grupos de 2 bipes, sem retain');
  // Aviso (TIPOS_AVISO): só o bipe; nada do toque contínuo do Crítico para este alerta.
  assert.ok(!estado.publicados.some(p => p.msg.alerta_id === 'novo-' + estado.inseridos.length && p.msg.acao === 'on'), 'aviso não toca o Crítico');
  estado.abertos = [{ id: 'fs-1', status: 'PENDENTE', tipo_medicao: 'falha_sensor', asset_id: estado.inseridos[0].asset_id, device_id: 'd1' }];
  await motor.avaliarLeituras([{ ...leitura('temperatura_ambiente', 24), id: 950, sensor_id: 'AHT10' }], cadastro, AGORA);
  assert.ok(estado.atualizados.some(u => u.id === 'fs-1' && u.campos.status === 'RESOLVIDO'), 'leitura válida resolve o aviso');
});

test('Falha de sensor que volta logo depois de resolvida: o aviso reabre quando o rearme vence', async () => {
  await new Promise(r => setTimeout(r, 20));
  estado.inseridos = [];
  const falha = (i) => ({ ...leitura('umidade_relativa', 0), id: 980 + i, sensor_id: 'AHT10-B', status: 'STATUS_SENSOR_FAULT' });
  // Aviso anterior resolvido há 1 min: dentro do rearme, a 3ª falha não reabre.
  estado.ultimo = { id: 'fs-0', status: 'RESOLVIDO', severity: 'Atenção', resolved_at: iso(AGORA - 60000), created_at: iso(AGORA - 600000) };
  for (let i = 1; i <= 3; i++) await motor.avaliarLeituras([falha(i)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 0, 'dentro do rearme não reabre');
  // O sensor segue em falha e o rearme venceu: a 4ª falha abre o aviso (antes, só a 3ª tentava).
  estado.ultimo = { ...estado.ultimo, resolved_at: iso(AGORA - 5 * 60000) };
  await motor.avaliarLeituras([falha(4)], cadastro, AGORA);
  assert.equal(estado.inseridos.length, 1);
  assert.equal(estado.inseridos[0].tipo_medicao, 'falha_sensor');
});
