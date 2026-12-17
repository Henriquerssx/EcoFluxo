// Hidrômetro parado (CT36) e luz de alerta comandada pelo painel, com banco e broker simulados.
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const AGORA = Date.parse('2026-12-03T12:00:00Z');
const H = 3600000;
const iso = ms => new Date(ms).toISOString();
const loc = { id: 'l1', name: 'Laboratório', building_name: 'Bancada de testes' };
const caixa = { id: 'cx', asset_code: 'CAIXA-01', name: "Caixa d'água", asset_type: 'CAIXA_DAGUA', specialty: 'hidraulica', location_id: 'l1', locations: loc };
const disp = { id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'cx', location_id: 'l1', sampling_interval_s: 10, last_ping: iso(AGORA - 5000), is_active: true };

let estado;
beforeEach(() => {
  estado = { ultimo: null, inseridos: [], atualizados: [], auditados: [], eventos: [], publicados: [], confirmados: [], limiares: [], abertos: [], parada: null, brokerFalha: null };
});

mock.module('../repositories/alertaRepository.js', { namedExports: {
  ultimoDoPar: async () => estado.ultimo,
  inserir: async a => { estado.inseridos.push(a); return { ...a, id: 'novo-' + estado.inseridos.length }; },
  atualizarSe: async (id, st, campos) => { estado.atualizados.push({ id, st, campos }); return { id, ...campos }; },
  listarLimiares: async () => estado.limiares,
  pendentesAntesDe: async () => [],
  listarAbertos: async () => estado.abertos,
} });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => [disp] } });
mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => [caixa] } });
mock.module('../repositories/telemetriaRepository.js', { namedExports: { paradaDoAcumulado: async () => estado.parada } });
mock.module('../services/eventosService.js', { namedExports: { emitir: (t, d) => estado.eventos.push({ t, d }) } });
mock.module('../services/auditoriaService.js', { namedExports: { auditar: async (req, e) => { estado.auditados.push(e); } } });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/mqttService.js', { namedExports: {
  publicar: (topico, msg, op) => { estado.publicados.push({ topico, msg, op }); return true; },
  publicarConfirmado: async (topico, msg, op) => { estado.confirmados.push({ topico, msg, op }); return estado.brokerFalha ? { ok: false, erro: estado.brokerFalha } : { ok: true }; },
} });

const motor = await import('../services/motorAlertasService.js');
const luz = await import('../services/luzAlertaService.js');
// Tópico do dispositivo como a ingestão aprende da primeira mensagem (services/prefixoMqttService.js).
(await import('../services/prefixoMqttService.js')).aprenderTopico(disp.device_code, 'jll/predio-01/bancada-01');
const regras = await import('../models/regrasAlerta.js');
const silenciar = () => mock.method(console, 'log', () => {});

/** Hidrômetro parado há `horas`, última leitura válida há 5 s (o dispositivo está comunicando). */
const parado = (horas, extra = {}) => ({ valor: 12.5, ultimaEm: iso(AGORA - 5000), asset_id: 'cx', sensor_id: 'YF-S201', paradoDesde: iso(AGORA - horas * H), mudouEm: iso(AGORA - horas * H), ...extra });

test('CT36: medição configurável em Limites (água), com padrão de 24 h (Atenção) e 72 h (Crítico)', () => {
  assert.ok(regras.CONFIGURAVEIS.agua.includes('horas_sem_fluxo'));
  assert.equal(regras.UNIDADE_DA_MEDICAO.horas_sem_fluxo, 'h');
  assert.equal(regras.categoriaDa('horas_sem_fluxo'), 'agua');
  const lims = regras.limiaresPara(caixa, 'horas_sem_fluxo', []);
  assert.deepEqual(lims.map(l => [l.sentido, l.atencao, l.critico]), [['acima', 24, 72]]);
  assert.equal(regras.avaliar(23.9, lims), null);
  assert.equal(regras.avaliar(24, lims).severidade, 'Atenção');
  assert.equal(regras.avaliar(72, lims).severidade, 'Crítico');
});

test('CT36: hidrômetro parado há 30 h com o dispositivo comunicando abre alerta de Atenção e acende o LED', async () => {
  silenciar();
  estado.parada = parado(30);
  await motor.verificarHidrometros(AGORA);
  mock.restoreAll();
  assert.equal(estado.inseridos.length, 1);
  const a = estado.inseridos[0];
  assert.deepEqual([a.tipo_medicao, a.severity, a.measured_value, a.unidade, a.asset_id], ['horas_sem_fluxo', 'Atenção', 30, 'h', 'cx']);
  assert.match(a.title, /Hidrômetro parado/);
  assert.match(a.message, /há 30 h 00 min .*limite de 24 h/);
  assert.equal(estado.auditados[0].acao, 'ALERT_CREATED');
  assert.deepEqual(estado.publicados, [{ topico: 'jll/predio-01/bancada-01/comando', msg: { comando: 'led_alerta', acao: 'ligar' }, op: { retain: true } }]);
});

test('CT36: parado há 80 h é Crítico (LED e buzzer); 2 h não abre nada', async () => {
  silenciar();
  estado.parada = parado(80);
  await motor.verificarHidrometros(AGORA);
  assert.equal(estado.inseridos[0].severity, 'Crítico');
  assert.ok(estado.publicados.some(p => p.msg.comando === 'buzzer' && p.msg.acao === 'on'));
  estado.inseridos = []; estado.publicados = [];
  estado.parada = parado(2);
  await motor.verificarHidrometros(AGORA);
  mock.restoreAll();
  assert.equal(estado.inseridos.length, 0);
  assert.equal(estado.publicados.length, 0);
});

test('CT36: dispositivo sem comunicação fica de fora (é o aviso de comunicação), e sem hidrômetro também', async () => {
  estado.parada = parado(30, { ultimaEm: iso(AGORA - 10 * 60000) });
  await motor.verificarHidrometros(AGORA);
  estado.parada = null;
  await motor.verificarHidrometros(AGORA);
  assert.equal(estado.inseridos.length, 0);
});

test('CT36: limite cadastrado pela gestão vale no lugar do padrão (prédio que fecha no fim de semana)', async () => {
  estado.limiares = [{ tipo_medicao: 'horas_sem_fluxo', asset_type: 'CAIXA_DAGUA', location_id: 'l1', attention_threshold: 60, critical_threshold: 96, ack_timeout_minutes: 30, hysteresis_minutes: 2 }];
  motor.recarregarLimiares();
  estado.parada = parado(30);
  await motor.verificarHidrometros(AGORA);
  assert.equal(estado.inseridos.length, 0);
  estado.limiares = []; motor.recarregarLimiares();
});

test('CT36: voltou a registrar consumo depois do alerta: resolve sozinho e apaga o LED', async () => {
  silenciar();
  const alerta = { id: 'a1', status: 'PENDENTE', tipo_medicao: 'horas_sem_fluxo', asset_id: 'cx', device_id: 'd1', created_at: iso(AGORA - 2 * H) };
  estado.parada = parado(0.1, { mudouEm: iso(AGORA - 6 * 60000) });
  // 1ª consulta: o alerta aberto; depois de resolvido, nenhum (o LED só apaga se não sobrar alerta).
  let chamadas = 0;
  Object.defineProperty(estado, 'abertos', { get: () => (chamadas++ === 0 ? [alerta] : []), configurable: true });
  await motor.verificarHidrometros(AGORA);
  mock.restoreAll();
  assert.deepEqual(estado.atualizados.map(u => [u.id, u.campos.status]), [['a1', 'RESOLVIDO']]);
  assert.match(estado.atualizados[0].campos.technical_notes, /voltou a registrar consumo/);
  assert.equal(estado.auditados.at(-1).acao, 'ALERT_RESOLVED');
  assert.ok(estado.publicados.some(p => p.msg.comando === 'led_alerta' && p.msg.acao === 'desligar'));
});

test('CT36: subir o limite não resolve o alerta (o hidrômetro continua parado)', async () => {
  estado.abertos = [{ id: 'a1', status: 'PENDENTE', tipo_medicao: 'horas_sem_fluxo', asset_id: 'cx', device_id: 'd1', created_at: iso(AGORA - 2 * H) }];
  estado.parada = parado(10, { mudouEm: iso(AGORA - 10 * H) });   // parado desde antes do alerta
  await motor.verificarHidrometros(AGORA);
  assert.equal(estado.atualizados.length, 0);
});

test('Luz de alerta: acender e apagar pelo painel publica o comando retido e espera a confirmação do broker', async () => {
  silenciar(); luz._reiniciar();
  const r = await luz.comandarLuz({ dispositivo: 'esp32-bancada-01', acao: 'ligar' }, { nome: 'Gestora' });
  assert.deepEqual([r.acao, r.enviada, r.entregue, r.topico, r.por], ['ligar', 'ligar', true, 'jll/predio-01/bancada-01/comando', 'Gestora']);
  assert.deepEqual(estado.confirmados[0], { topico: 'jll/predio-01/bancada-01/comando', msg: { comando: 'led_alerta', acao: 'ligar' }, op: { retain: true } });
  await luz.comandarLuz({ dispositivo: 'esp32-bancada-01', acao: 'desligar' }, { nome: 'Gestora' });
  mock.restoreAll();
  assert.equal(estado.confirmados[1].msg.acao, 'desligar');
  assert.ok(estado.eventos.some(e => e.t === 'luz_alerta' && e.d.acao === 'desligar' && e.d.entregue));
  const s = await luz.situacaoLuz(AGORA);
  assert.deepEqual([s.dispositivos[0].comunicando, s.dispositivos[0].automatico, s.dispositivos[0].ultimoComando.acao], [true, 'desligar', 'desligar']);
});

test('Luz de alerta: voltar ao automático manda o estado dos alertas (avisos não acendem a luz)', async () => {
  silenciar(); luz._reiniciar();
  estado.abertos = [{ id: 'x', device_id: 'd1', tipo_medicao: 'comunicacao', status: 'PENDENTE' }];
  const a = await luz.comandarLuz({ dispositivo: 'esp32-bancada-01', acao: 'automatico' }, {});
  assert.equal(a.enviada, 'desligar');
  estado.abertos.push({ id: 'y', device_id: 'd1', tipo_medicao: 'temperatura_ambiente', status: 'PENDENTE' });
  const b = await luz.comandarLuz({ dispositivo: 'esp32-bancada-01', acao: 'automatico' }, {});
  mock.restoreAll();
  assert.equal(b.enviada, 'ligar');
  assert.equal((await luz.situacaoLuz(AGORA)).dispositivos[0].alertasAbertos, 1);
});

test('Luz de alerta: broker sem confirmar devolve 503 com o motivo; entradas inválidas são recusadas', async () => {
  silenciar(); luz._reiniciar();
  estado.brokerFalha = 'o broker não confirmou em 5 s';
  await assert.rejects(luz.comandarLuz({ dispositivo: 'esp32-bancada-01', acao: 'ligar' }, {}), e => e.status === 503 && /não confirmou/.test(e.message) && e.registro.entregue === false);
  mock.restoreAll();
  assert.equal((await luz.situacaoLuz(AGORA)).dispositivos[0].ultimoComando.entregue, false);
  await assert.rejects(luz.comandarLuz({ dispositivo: 'esp32-bancada-01', acao: 'piscar' }, {}), e => e.status === 400);
  await assert.rejects(luz.comandarLuz({ dispositivo: 'outro', acao: 'ligar' }, {}), e => e.status === 404);
  await assert.rejects(luz.comandarLuz({ acao: 'ligar' }, {}), e => e.status === 400);
});
