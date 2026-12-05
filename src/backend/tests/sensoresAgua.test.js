// Camada de atualização para o sensor ultrassônico TUF-2000M (#218): identificação do sensor de água
// (sensor_id, escolha da gestão, assinatura), tratamento por perfil (faixa física e alertas na unidade
// de referência), sem regressão no YF-S201 invasivo, troca de sensor sem ajuste manual, leitura não
// reconhecida rejeitada e guardada até a gestão responder, e consumo que não mistura os dois contadores.
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const D = { id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'cx', location_id: 'l1', topico_mqtt: null };
const CAIXA = { id: 'cx', asset_type: 'CAIXA_DAGUA', location_id: 'l1' };
const estado = { inseridas: [], alertas: [], eventos: [], escolhas: [], rpc: null, falharGravacao: 0, falharEscolha: false };
mock.module('../database/supabase.js', { namedExports: {
  supabase: {
    from: () => ({
      select: async () => ({ data: estado.escolhas, error: null }),
      upsert: async linha => (estado.falharEscolha ? { error: { code: '42501', message: 'permissão negada' } } : (estado.escolhas.push(linha), { error: null })),
    }),
    rpc: async () => estado.rpc ?? { data: null, error: { code: 'PGRST202', message: 'função ausente' } },
  },
  bancoAusente: [], exigirBanco: () => { throw new Error('sem banco nos testes'); }, verificar: x => x.data,
} });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => [D], registrarContato: async () => {} } });
mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => [CAIXA], registrarComunicacao: async () => {}, listarLocais: async () => [{ id: 'l1', building_name: 'Bancada de testes' }] } });
mock.module('../repositories/telemetriaRepository.js', { namedExports: {
  inserirLote: async linhas => {
    if (estado.falharGravacao > 0) { estado.falharGravacao--; throw new Error('banco fora do ar'); }   // sem SQLSTATE: lote volta à fila
    estado.inseridas.push(...linhas); return linhas.map((l, i) => ({ id: i + 1, ...l }));
  },
  registrarBoots: async () => {},
  existentesPorChave: async () => [],
  ultimasLeituras: async () => [...estado.inseridas].reverse(),
  ultimasLeiturasDe: async (ids, tipos) => [...estado.inseridas].reverse().filter(l => tipos.includes(l.tipo_medicao)),
  leiturasDaMedicaoPaginadas: async tipo => estado.inseridas.filter(l => l.tipo_medicao === tipo).map(l => ({ ...l, recorded_at: l.recorded_at })),
} });
mock.module('../services/motorAlertasService.js', { namedExports: {
  avaliarLeituras: async l => { estado.alertas.push(...l.filter(x => x.status === 'STATUS_NORMAL')); },
  limiaresAtuais: async () => [],
} });
mock.module('../services/eventosService.js', { namedExports: { emitir: (tipo, dados) => estado.eventos.push({ tipo, ...dados }) } });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/comparacaoService.js', { namedExports: { invalidarCache: () => {} } });
mock.module('../services/fechamentoService.js', { namedExports: {
  recalcularDias: async () => [], diaBrt: d => new Date(d.getTime() - 3 * 3600000).toISOString().slice(0, 10),
} });
mock.module('../services/syncService.js', { namedExports: { responderSync: async () => null } });
mock.module('../services/cartaoSdService.js', { namedExports: { tratarEventoSd: async () => null } });
mock.module('../services/horaService.js', { namedExports: { marcarPendentes: () => {} } });

const modelo = await import('../models/sensoresAgua.js');
const sensores = await import('../services/sensorAguaService.js');
const ing = await import('../services/ingestaoService.js');
const { consumoPorIntervalo } = await import('../services/calculos.js');
const { avaliar, limiaresPara } = await import('../models/regrasAlerta.js');

const TOPICO = 'jll/predio-01/bancada-01/telemetria';
let amostra = 0;
const leitura = o => ({
  device_id: 'esp32-bancada-01', timestamp_coleta: new Date().toISOString(), status: 'STATUS_NORMAL',
  amostra: ++amostra, boot_id: 3, uptime_s: 100, hora_valida: true, pulsos: 0, ...o,
});
// Um ciclo do TUF-2000M como no Monitor Serial da bancada (amostra=142).
const cicloTuf = (o = {}) => [
  leitura({ sensor_id: 'TUF-2000M', tipo_medicao: 'vazao_instantanea', valor: -0.0441, unidade: 'm3/h', ...o }),
  leitura({ sensor_id: 'TUF-2000M', tipo_medicao: 'velocidade_fluxo', valor: -0.061, unidade: 'm/s', ...o }),
  leitura({ sensor_id: 'TUF-2000M', tipo_medicao: 'qualidade_sinal', valor: 76, unidade: '0-99', ...o }),
  leitura({ sensor_id: 'TUF-2000M', tipo_medicao: 'volume_periodo', valor: 0, unidade: 'm3', ...o }),
  leitura({ sensor_id: 'TUF-2000M', tipo_medicao: 'volume_acumulado', valor: 0, unidade: 'm3', ...o }),
];
const cicloYf = () => [
  leitura({ sensor_id: 'YF-S201', tipo_medicao: 'vazao_instantanea', valor: 3.2, unidade: 'L/min' }),
  leitura({ sensor_id: 'YF-S201', tipo_medicao: 'volume_periodo', valor: 0.53, unidade: 'L' }),
  leitura({ sensor_id: 'YF-S201', tipo_medicao: 'volume_acumulado', valor: 12.5, unidade: 'L' }),
];
const publicar = ls => { for (const l of ls) ing.receberMensagem(TOPICO, Buffer.from(JSON.stringify(l))); };
const silenciar = () => [mock.method(console, 'warn', () => {}), mock.method(console, 'log', () => {})];

beforeEach(() => {
  estado.inseridas = []; estado.alertas = []; estado.eventos = []; estado.escolhas = []; estado.rpc = null; estado.falharGravacao = 0; estado.falharEscolha = false;
  sensores._reiniciar();
  sensores.aoLiberar(itens => { for (const i of itens) ing.receberMensagem(TOPICO, Buffer.from(JSON.stringify(i.dados))); });
});

test('Identificação pelo sensor_id, com apelidos', () => {
  const r = modelo.identificar({ sensor_id: 'TUF-2000M', tipo_medicao: 'velocidade_fluxo', unidade: 'm/s' });
  assert.equal(r.ok && r.perfil.id, 'TUF-2000M');
  assert.equal(r.por, 'sensor_id');
  assert.equal(modelo.identificar({ sensor_id: 'tuf_2000m', tipo_medicao: 'vazao_instantanea', unidade: 'm³/h' }).perfil.id, 'TUF-2000M');
  assert.equal(modelo.identificar({ sensor_id: 'YF-S201', tipo_medicao: 'vazao_instantanea', unidade: 'L/min' }).perfil.id, 'YF-S201');
  // Outras medições não passam pela camada.
  assert.deepEqual(modelo.identificar({ sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', unidade: 'C' }), { ok: true, perfil: null, por: null });
});

test('Payload incompatível com o sensor reconhecido é rejeitado, sem pergunta', () => {
  const a = modelo.identificar({ sensor_id: 'YF-S201', tipo_medicao: 'velocidade_fluxo', unidade: 'm/s' });
  assert.equal(a.ok, false); assert.equal(a.perguntar, false); assert.match(a.motivo, /não mede velocidade_fluxo/);
  const b = modelo.identificar({ sensor_id: 'TUF-2000M', tipo_medicao: 'vazao_instantanea', unidade: 'pés/s' });
  assert.equal(b.ok, false); assert.equal(b.perguntar, false); assert.match(b.motivo, /unidade/);
  // sensor_id desconhecido com unidade que nenhum perfil aceita: payload inválido, sem perguntar à gestão
  // (a resposta não mudaria nada: a leitura seria rejeitada de novo).
  for (const [tipo, un] of [['vazao_instantanea', 'lpm'], ['qualidade_sinal', 'un']]) {
    const c = modelo.identificar({ sensor_id: 'FLUXO-1', tipo_medicao: tipo, unidade: un });
    assert.equal(c.ok, false); assert.equal(c.perguntar, false, tipo + ' em ' + un); assert.match(c.motivo, /nenhum sensor/);
  }
});

test('sensor_id desconhecido: assinatura da leitura, escolha da gestão ou pergunta', () => {
  const ass = modelo.identificar({ sensor_id: 'ULTRASSOM', tipo_medicao: 'qualidade_sinal', unidade: '0-99' });
  assert.equal(ass.perfil.id, 'TUF-2000M'); assert.equal(ass.por, 'assinatura');      // medição exclusiva
  assert.equal(modelo.identificar({ sensor_id: 'X', tipo_medicao: 'vazao_instantanea', unidade: 'm3/h' }).perfil.id, 'TUF-2000M');   // unidade nativa
  assert.equal(modelo.identificar({ sensor_id: 'X', tipo_medicao: 'volume_acumulado', unidade: 'L' }).perfil.id, 'YF-S201');
  const amb = modelo.identificar({ sensor_id: 'FLUXO-1', tipo_medicao: 'vazao_instantanea', unidade: 'L/s' });
  assert.equal(amb.ok, false); assert.equal(amb.perguntar, true);
  const esc = modelo.identificar({ sensor_id: 'FLUXO-1', tipo_medicao: 'vazao_instantanea', unidade: 'L/s' }, 'TUF-2000M');
  assert.equal(esc.perfil.id, 'TUF-2000M'); assert.equal(esc.por, 'usuario');
});

test('Alertas na unidade de referência: 0,9 m³/h do TUF-2000M = 15 L/min (Atenção a partir de 12 L/min)', () => {
  const v = modelo.valorParaAlerta('vazao_instantanea', 0.9, 'm3/h');
  assert.ok(Math.abs(v.valor - 15) < 1e-9); assert.equal(v.unidade, 'L/min');
  const r = avaliar(v.valor, limiaresPara({ asset_type: 'CAIXA_DAGUA' }, 'vazao_instantanea', []));
  assert.equal(r?.severidade, 'Atenção');
  assert.deepEqual(modelo.valorParaAlerta('vazao_instantanea', 3.2, 'L/min'), { valor: 3.2, unidade: 'L/min' });
  assert.deepEqual(modelo.valorParaAlerta('corrente_rms', 5, 'A'), { valor: 5, unidade: 'A' });
});

test('TUF-2000M: grava as 5 medições como vieram; vazão negativa perto do zero é válida', async () => {
  publicar(cicloTuf());
  await ing.descarregar();
  assert.deepEqual(estado.inseridas.map(l => l.tipo_medicao), ['vazao_instantanea', 'velocidade_fluxo', 'qualidade_sinal', 'volume_periodo', 'volume_acumulado']);
  assert.ok(estado.inseridas.every(l => l.sensor_id === 'TUF-2000M' && l.status === 'STATUS_NORMAL' && l.asset_id === 'cx'));
  assert.equal(estado.inseridas[0].valor, -0.0441);
  assert.equal(estado.inseridas[0].unidade, 'm3/h');
  // Fora da faixa do perfil (60 m³/h = 1.000 L/min): falha de sensor, fora dos alertas e dos totais.
  const [av] = silenciar();
  publicar([leitura({ sensor_id: 'TUF-2000M', tipo_medicao: 'vazao_instantanea', valor: 75, unidade: 'm3/h' })]);
  await ing.descarregar();
  av.mock.restore(); mock.restoreAll();
  assert.equal(estado.inseridas.at(-1).status, 'STATUS_SENSOR_FAULT');
});

test('YF-S201: sem regressão (mesmas linhas, mesma faixa de 0 a 60 L/min)', async () => {
  publicar(cicloYf());
  await ing.descarregar();
  assert.deepEqual(estado.inseridas.map(l => [l.sensor_id, l.tipo_medicao, l.valor, l.unidade, l.status]), [
    ['YF-S201', 'vazao_instantanea', 3.2, 'L/min', 'STATUS_NORMAL'],
    ['YF-S201', 'volume_periodo', 0.53, 'L', 'STATUS_NORMAL'],
    ['YF-S201', 'volume_acumulado', 12.5, 'L', 'STATUS_NORMAL'],
  ]);
  silenciar();
  publicar([leitura({ sensor_id: 'YF-S201', tipo_medicao: 'vazao_instantanea', valor: -1, unidade: 'L/min' })]);
  await ing.descarregar();
  mock.restoreAll();
  assert.equal(estado.inseridas.at(-1).status, 'STATUS_SENSOR_FAULT');   // o invasivo não mede fluxo reverso
});

test('Troca de sensor no mesmo dispositivo: novo tratamento sem ajuste manual, com aviso aos painéis', async () => {
  silenciar();
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-03T12:00:00Z') });
  publicar(cicloYf());
  await ing.descarregar();
  mock.timers.tick(5 * 60000);   // o YF-S201 ficou 5 min; depois entra o TUF-2000M
  publicar(cicloTuf());
  await ing.descarregar();
  mock.timers.reset();
  mock.restoreAll();
  assert.equal(estado.inseridas.filter(l => l.sensor_id === 'TUF-2000M').length, 5);
  assert.ok(estado.eventos.some(e => e.tipo === 'troca' && e.de === 'YF-S201' && e.para === 'TUF-2000M'));
  assert.equal(sensores.estadoSensores.trocas, 1);
  const s = await sensores.situacaoSensores();
  assert.equal(s.dispositivos[0].perfil.id, 'TUF-2000M');
  assert.equal(s.dispositivos[0].perfilAnterior, 'YF-S201');
  assert.deepEqual(Object.keys(s.dispositivos[0].medicoes).sort(), ['qualidade_sinal', 'vazao_instantanea', 'velocidade_fluxo', 'volume_acumulado', 'volume_periodo']);
});

test('Dois sensores no mesmo dispositivo, alternando a cada ciclo: sem inundar o log nem recarregar os painéis', async () => {
  const [, lg] = silenciar();
  for (let i = 0; i < 4; i++) {
    publicar(i % 2 ? cicloTuf() : cicloYf());
    await ing.descarregar();
  }
  mock.restoreAll();
  assert.equal(estado.inseridas.length, 16);                 // todas gravadas, cada uma com o tratamento do seu perfil
  assert.equal(sensores.estadoSensores.trocas, 0);
  assert.equal(estado.eventos.filter(e => e.tipo === 'troca').length, 0);
  assert.ok(!lg.mock.calls.some(c => /troca de sensor/.test(c.arguments[0])));
});

test('Banco fora do ar: a leitura na quarentena não entra de novo a cada tentativa', async () => {
  silenciar(); mock.method(console, 'error', () => {});
  const antes = ing.estadoIngestao.rejeitadas;
  publicar([
    leitura({ sensor_id: 'FLUXO-1', tipo_medicao: 'vazao_instantanea', valor: 0.05, unidade: 'L/s' }),
    leitura({ sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', valor: 24, unidade: 'C' }),
  ]);
  estado.falharGravacao = 2;
  await ing.descarregar();
  await ing.descarregar();
  await ing.descarregar();   // banco de volta
  mock.restoreAll();
  assert.deepEqual(estado.inseridas.map(l => l.tipo_medicao), ['temperatura_ambiente']);   // o resto do lote volta e é gravado
  assert.equal(ing.estadoIngestao.rejeitadas, antes + 1);
  const p = (await sensores.situacaoSensores()).pendentes[0];
  assert.deepEqual([p.quantas, p.guardadas], [1, 1]);
});

test('Sensor não reconhecido: rejeitado no log, sem derrubar a ingestão; a gestão responde e as leituras entram', async () => {
  const [av] = silenciar();
  const rejeitadasAntes = ing.estadoIngestao.rejeitadas;
  publicar([
    leitura({ sensor_id: 'FLUXO-1', tipo_medicao: 'vazao_instantanea', valor: 0.05, unidade: 'L/s' }),
    leitura({ sensor_id: 'AHT10', tipo_medicao: 'temperatura_ambiente', valor: 24, unidade: 'C' }),   // o resto segue
  ]);
  await ing.descarregar();
  assert.deepEqual(estado.inseridas.map(l => l.tipo_medicao), ['temperatura_ambiente']);
  assert.equal(ing.estadoIngestao.rejeitadas, rejeitadasAntes + 1);
  assert.ok(av.mock.calls.some(c => /leitura rejeitada .*FLUXO-1|não reconhecido/.test(c.arguments[0])));
  const s = await sensores.situacaoSensores();
  assert.equal(s.pendentes.length, 1);
  assert.equal(s.pendentes[0].sensorId, 'FLUXO-1');
  assert.ok(estado.eventos.some(e => e.tipo === 'pendente'));

  const r = await sensores.definirSensor({ dispositivo: 'esp32-bancada-01', sensorId: 'FLUXO-1', perfil: 'TUF-2000M' }, { id: 'u1' });
  assert.deepEqual([r.liberadas, r.descartadas, r.persistido], [1, 0, true]);
  assert.equal(estado.escolhas[0].perfil, 'TUF-2000M');
  await ing.descarregar();
  mock.restoreAll();
  const nova = estado.inseridas.at(-1);
  // Gravada com o sensor_id publicado (a sincronização do cartão SD e a chave única usam esse valor).
  assert.deepEqual([nova.sensor_id, nova.tipo_medicao, nova.unidade, nova.status], ['FLUXO-1', 'vazao_instantanea', 'L/s', 'STATUS_NORMAL']);
  const depois = await sensores.situacaoSensores();
  assert.equal(depois.pendentes.length, 0);
  assert.equal(depois.dispositivos[0].perfil.id, 'TUF-2000M');   // o perfil vem da escolha da gestão
  assert.equal(depois.dispositivos[0].identificadoPor, 'usuario');
  // Próximas leituras do mesmo sensor_id já entram pela escolha.
  publicar([leitura({ sensor_id: 'FLUXO-1', tipo_medicao: 'vazao_instantanea', valor: 0.06, unidade: 'L/s' })]);
  silenciar();
  await ing.descarregar();
  mock.restoreAll();
  assert.equal(estado.inseridas.at(-1).valor, 0.06);
});

test('Resposta da gestão: valida perfil, dispositivo e não contradiz um sensor_id conhecido', async () => {
  await assert.rejects(sensores.definirSensor({ dispositivo: 'esp32-bancada-01', sensorId: 'X', perfil: 'ABC' }), /Perfil/);
  await assert.rejects(sensores.definirSensor({ dispositivo: 'outro', sensorId: 'X', perfil: 'YF-S201' }), /não encontrado/);
  await assert.rejects(sensores.definirSensor({ dispositivo: 'esp32-bancada-01', sensorId: 'TUF-2000M', perfil: 'YF-S201' }), e => e.codigo === 'SENSOR_JA_RECONHECIDO');
});

test('Resposta da gestão: se o banco recusar a escolha, nada muda (nem a escolha, nem a quarentena)', async () => {
  silenciar();
  publicar([leitura({ sensor_id: 'FLUXO-2', tipo_medicao: 'vazao_instantanea', valor: 0.05, unidade: 'L/s' })]);
  await ing.descarregar();
  estado.falharEscolha = true;
  await assert.rejects(sensores.definirSensor({ dispositivo: 'esp32-bancada-01', sensorId: 'FLUXO-2', perfil: 'TUF-2000M' }, { id: 'u1' }), e => e.status === 502);
  estado.falharEscolha = false;
  publicar([leitura({ sensor_id: 'FLUXO-2', tipo_medicao: 'vazao_instantanea', valor: 0.06, unidade: 'L/s' })]);
  await ing.descarregar();
  mock.restoreAll();
  assert.equal(estado.inseridas.length, 0);   // a escolha não ficou valendo na memória
  assert.equal((await sensores.situacaoSensores()).pendentes[0].guardadas, 2);
});

test('Payload inválido continua rejeitado na validação, sem derrubar a ingestão', async () => {
  const [av] = silenciar();
  const antes = ing.estadoIngestao.rejeitadas;
  ing.receberMensagem(TOPICO, Buffer.from('{"device_id":"esp32-bancada-01","sensor_id":"TUF-2000M"'));
  publicar([{ ...leitura({ sensor_id: 'TUF-2000M', tipo_medicao: 'vazao_instantanea', unidade: 'm3/h' }), valor: 'abc' }]);
  publicar(cicloTuf());
  await ing.descarregar();
  mock.restoreAll();
  assert.equal(ing.estadoIngestao.rejeitadas, antes + 2);
  assert.equal(estado.inseridas.length, 5);
  assert.ok(av);
});

test('Consumo: o intervalo da troca de sensor não soma o salto entre os contadores', () => {
  // YF (0,0125 m³) -> TUF (totalizador em 1.234 m³) -> TUF 1.234,5 m³
  assert.deepEqual(consumoPorIntervalo([0.01, 0.0125, 1234, 1234.5], ['YF-S201', 'YF-S201', 'TUF-2000M', 'TUF-2000M']).map(v => +v.toFixed(6)), [0.0025, 0, 0.5]);
  assert.deepEqual(consumoPorIntervalo([1, 2, 3]), [1, 1]);   // sem origens: como antes
});

test('Consumo: salto maior que o sensor mede no intervalo não é consumo (totalizador lido pela 1ª vez)', () => {
  const hora = 3600000;
  assert.equal(modelo.saltoMaximoM3('TUF-2000M', hora), 60);          // 1.000 L/min = 60 m³/h
  assert.ok(Math.abs(modelo.saltoMaximoM3('YF-S201', hora) - 3.6) < 1e-12);   // 60 L/min = 3,6 m³/h
  assert.equal(modelo.saltoMaximoM3('AHT10', hora), null);
  // Caso real da bancada: TUF publicou o totalizador 0 e, uma hora depois, 1.610,761 m³.
  const lim = [60, 60, 60];
  assert.deepEqual(consumoPorIntervalo([0, 0, 1610.761, 1610.9], ['TUF-2000M', 'TUF-2000M', 'TUF-2000M', 'TUF-2000M'], lim).map(v => +v.toFixed(3)), [0, 0, 0.139]);
});

test('Consumo: zero normal do totalizador é base válida; leitura ausente continua sem base', () => {
  const H = 3600000, t0 = Date.parse('2026-12-03T00:00:00Z');
  const fr = n => Array.from({ length: n + 1 }, (_, i) => new Date(t0 + i * H));
  const tuf = (valor, ms) => ({ valor, recorded_at: new Date(ms).toISOString(), sensor_id: 'TUF-2000M' });
  // ESP32 desligado 12 h: o totalizador do medidor somou 70 m³; a leitura nova chega na 13ª hora.
  const desligado = [tuf(100, t0 - 60000), ...Array(12).fill(tuf(100, t0 - 60000)), tuf(170, t0 + 12.5 * H)];
  const lim = modelo.maximosDoAcumulado(desligado, fr(13));
  assert.ok(lim[12] >= 70, 'limite pelas 12,5 h entre as leituras: ' + lim[12]);
  assert.deepEqual(consumoPorIntervalo(desligado.map(l => l.valor), desligado.map(l => l.sensor_id), lim).at(-1), 70);
  // Totalizador zerado e normal: 0 -> 1 m³ em uma hora deve contar como consumo.
  const primeiraHora = [tuf(0, t0 - 1000), tuf(1, t0 + H)];
  const limitePrimeiraHora = modelo.maximosDoAcumulado(primeiraHora, fr(1));
  assert.ok(limitePrimeiraHora[0] >= 1);
  assert.deepEqual(consumoPorIntervalo([0, 1], ['TUF-2000M', 'TUF-2000M'], limitePrimeiraHora), [1]);
  // Sem leitura de base, o limite existe, mas não inventa consumo.
  const semBase = modelo.maximosDoAcumulado([null, tuf(1, t0 + H)], fr(1));
  assert.ok(semBase[0] > 0);
  assert.deepEqual(consumoPorIntervalo([null, 1], [null, 'TUF-2000M'], semBase), [0]);
  // 800 m³ em um dia é plausível para o limite do perfil e conta desde o zero válido.
  const dia = [tuf(0, t0 - 1000), tuf(800, t0 + 23 * H)];
  const limiteDia = modelo.maximosDoAcumulado(dia, [new Date(t0), new Date(t0 + 24 * H)]);
  assert.ok(limiteDia[0] >= 800);
  assert.deepEqual(consumoPorIntervalo([0, 800], ['TUF-2000M', 'TUF-2000M'], limiteDia), [800]);
  assert.deepEqual(consumoPorIntervalo([0, 80], ['TUF-2000M', 'TUF-2000M'], [60]), [0]);
  // YF-S201 (contador do ESP32) começa em 0 de verdade: sem a regra do zero.
  const yf = [{ valor: 0, recorded_at: new Date(t0).toISOString(), sensor_id: 'YF-S201' }, { valor: 0.5, recorded_at: new Date(t0 + H).toISOString(), sensor_id: 'YF-S201' }];
  assert.ok(Math.abs(modelo.maximosDoAcumulado(yf, fr(1))[0] - 3.6) < 1e-12);
  assert.deepEqual(modelo.maximosDoAcumulado([null, null], fr(1)), [null]);
});

test('Consolidado da água por sensor: função do banco ou, sem a migração, agregado no backend', async () => {
  const [av] = silenciar();
  publicar(cicloYf());
  publicar(cicloTuf());
  publicar(cicloTuf({ amostra: undefined }).map(l => ({ ...l, amostra: ++amostra, valor: l.tipo_medicao === 'qualidade_sinal' ? 41 : l.tipo_medicao === 'vazao_instantanea' ? 0.6 : l.tipo_medicao === 'volume_periodo' ? 0.0002 : l.valor })));
  await ing.descarregar();
  const c = await sensores.consolidadoAgua(7);
  mock.restoreAll();
  assert.equal(c.origem, 'backend');
  assert.ok(av.mock.calls.some(x => /consolidar_agua indisponível/.test(x.arguments[0])));
  assert.deepEqual(c.grupos.map(g => g.perfil.id), ['TUF-2000M', 'YF-S201']);
  const tuf = c.grupos[0];
  assert.equal(tuf.edificio, 'Bancada de testes');
  assert.deepEqual(tuf.medicoes.map(m => m.medicao), ['vazao_instantanea', 'velocidade_fluxo', 'qualidade_sinal', 'volume_periodo', 'volume_acumulado']);
  const vz = tuf.medicoes[0];
  assert.equal(vz.validas, 2);
  assert.ok(Math.abs(vz.maximoRef - 10) < 1e-9, '0,6 m³/h = 10 L/min');
  assert.equal(vz.unidadeRef, 'L/min');
  assert.deepEqual(tuf.qualidade, { media: 58.5, minima: 41, abaixoPct: 0.5, limite: 60 });
  assert.ok(Math.abs(tuf.volumeM3 - 0.0002) < 1e-12);
  assert.ok(Math.abs(c.grupos[1].volumeM3 - 0.00053) < 1e-12, '0,53 L do YF-S201');
  // Com a função no banco: usa o agregado dela.
  estado.rpc = { data: [{ device_id: 'd1', sensor_id: 'TUF-2000M', tipo_medicao: 'qualidade_sinal', unidade: '0-99', validas: '10', falhas: '2', minimo: 50, media: 70, maximo: 90, soma: 700, abaixo_qualidade: '1', primeira_em: 'a', ultima_em: 'b', ultimo_valor: 80 }], error: null };
  const b = await sensores.consolidadoAgua(30);
  assert.equal(b.origem, 'banco');
  assert.equal(b.dias, 30);
  assert.deepEqual(b.grupos[0].qualidade, { media: 70, minima: 50, abaixoPct: 0.1, limite: 60 });
  assert.ok(Math.abs(b.grupos[0].medicoes[0].pctValidas - 10 / 12) < 1e-12);
});
