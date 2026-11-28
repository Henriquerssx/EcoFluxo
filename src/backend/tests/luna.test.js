// Luna (RF01): cada perfil só recebe os dados da própria visão. O filtro fica nas ferramentas, antes do
// Gemini; o teste confere o que chegaria ao modelo (fetch simulado, sem rede nem chave real).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const AGORA = new Date().toISOString();
const leitura = (medicao, valor, unidade) => ({ medicao, sensor: 'S', dispositivo: 'esp32-bancada-01', valor, unidade, status: 'STATUS_NORMAL', em: AGORA });
const consumo = { total: 0.5, anterior: 0.4, variacao: 25, pico: { rotulo: '10h', valor: 0.1 }, porHora: [{ rotulo: '10h', valor: 0.1 }] };
const visao = {
  sites: [{ nome: 'Bancada de testes', dispositivos: 1, alertas: 3 }],
  energia: consumo, agua: consumo,
  leituras24h: { total: 100, validas: 90, falhas: 10 },
  disponibilidade: { percentual: 75, foraDoNormal: 1 },
  alertas: { abertos: 3, criticos: 1, pendentes: 2 },
  dispositivos: [{ codigo: 'esp32-bancada-01', estado: 'conectado', ultimoContato: AGORA, cicloS: 10 }],
  medicoes: [leitura('energia_acumulada', 1.2, 'kWh'), leitura('vibracao_rms', 0.9, 'g'), leitura('vazamento_detectado', 1, 'bool'), leitura('vazao_instantanea', 4, 'L/min')],
};
const ativos = { ativos: [{ codigo: 'HVAC-01', nome: 'Ar', grupo: 'climatizacao', estado: 'normal', tier1: true, site: 'Bancada', local: '', ultimaComunicacao: AGORA, alertasAbertos: 0, medicoes: [leitura('vibracao_rms', 0.9, 'g'), leitura('energia_acumulada', 1.2, 'kWh')], relacionadas: [] }] };
const ALERTA_SECRETO = 'ALERTA-OPERACIONAL-SECRETO';
const consultasHistorico = [];

mock.module('../config/index.js', { namedExports: { config: { gemini: { chave: 'chave-de-teste', modelo: 'modelo-teste' }, fusoHorario: 'America/Sao_Paulo' }, faltando: () => [] } });
mock.module('../services/visaoGeralService.js', { namedExports: { montarVisaoGeral: async () => visao } });
mock.module('../services/ativosService.js', { namedExports: { montarAtivos: async () => ativos } });
mock.module('../services/alertasService.js', { namedExports: { montarAlertas: async () => ({ alertas: [
  { titulo: ALERTA_SECRETO, tipo: 'alerta', nivel: 'critico', situacao: 'PENDENTE', ativo: 'Ar', codigo: 'HVAC-01', predio: 'Bancada', haMin: 5, leitura: null },
  { titulo: 'Alerta de outro prédio', tipo: 'alerta', nivel: 'atencao', situacao: 'PENDENTE', ativo: 'Bomba', codigo: 'B-02', predio: 'Torre Sul', haMin: 9, leitura: null },
] }) } });
const historicoPorAtivos = [];
mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => [
  { id: 'a-bancada', location_id: 'l1', locations: { building_name: 'Bancada' } },
  { id: 'a-torre', location_id: 'l2', locations: { building_name: 'Torre Sul' } },
] } });
mock.module('../services/mqttService.js', { namedExports: { estadoMqtt: { conectado: true, mensagens: 1 } } });
mock.module('../services/ingestaoService.js', { namedExports: { estadoIngestao: { recebidas: 1, gravadas: 1, rejeitadas: 0, naoCadastrados: [] }, tamanhoFila: () => 0 } });
mock.module('../repositories/telemetriaRepository.js', {
  namedExports: { leiturasDaMedicao: async (tipo, _desde, _lim, ativoIds) => { consultasHistorico.push(tipo); historicoPorAtivos.push(ativoIds); return [{ valor: '1', unidade: 'x', sensor_id: 'S', status: 'STATUS_NORMAL', recorded_at: AGORA }]; } },
});

const { FERRAMENTAS, FERRAMENTAS_DO_PERFIL, MEDICOES_DO_PERFIL, declaracoes, perguntarLuna } = await import('../services/lunaService.js');
const consultor = { nome: 'Rafael', perfil: 'consultor' };
const tecnico = { nome: 'Carlos', perfil: 'tecnico', predios: ['Bancada'] };
const gestor = { nome: 'Juliana', perfil: 'gestor' };

test('Ferramentas por perfil: consultor sem painel operacional, alertas, ativos ou fluxo', () => {
  assert.deepEqual(FERRAMENTAS_DO_PERFIL.consultor, ['resumo_indicadores', 'historico_medicao']);
  assert.ok(!FERRAMENTAS_DO_PERFIL.tecnico.includes('resumo_painel'));
  assert.ok(!FERRAMENTAS_DO_PERFIL.tecnico.includes('resumo_indicadores'));
});

test('resumo_indicadores: só consumo, sem alertas, disponibilidade, dispositivos ou medições operacionais', async () => {
  const r = await FERRAMENTAS.resumo_indicadores.executar({}, consultor);
  for (const proibido of ['alertas', 'disponibilidade_percentual', 'ativos_fora_do_normal', 'dispositivos', 'ultimas_medicoes']) assert.equal(r[proibido], undefined, proibido);
  assert.deepEqual(r.ultimas_medicoes_de_consumo.map(m => m.medicao), ['energia_acumulada', 'vazao_instantanea']);
  assert.ok(r.energia_24h && r.agua_24h);
});

test('historico_medicao: enum e validação seguem o perfil', async () => {
  const enumDe = p => declaracoes(['historico_medicao'], p)[0].parameters.properties.tipo_medicao.enum;
  assert.deepEqual(enumDe('consultor'), MEDICOES_DO_PERFIL.consultor);
  assert.ok(!enumDe('consultor').includes('vibracao_rms') && !enumDe('consultor').includes('vazamento_detectado'));
  assert.ok(!enumDe('tecnico').includes('energia_acumulada') && !enumDe('tecnico').includes('volume_acumulado'));
  assert.ok(enumDe('gestor').includes('energia_acumulada') && enumDe('gestor').includes('vibracao_rms'));
  // A lista completa continua na definição (o clone não altera o original).
  assert.ok(FERRAMENTAS.historico_medicao.parametros.properties.tipo_medicao.enum.includes('vibracao_rms'));

  consultasHistorico.length = 0;
  assert.ok((await FERRAMENTAS.historico_medicao.executar({ tipo_medicao: 'vibracao_rms' }, consultor)).erro);
  assert.ok((await FERRAMENTAS.historico_medicao.executar({ tipo_medicao: 'energia_acumulada' }, tecnico)).erro);
  assert.equal(consultasHistorico.length, 0, 'medição fora do perfil nem chega ao banco');
  assert.equal((await FERRAMENTAS.historico_medicao.executar({ tipo_medicao: 'energia_acumulada' }, consultor)).erro, undefined);
  assert.equal((await FERRAMENTAS.historico_medicao.executar({ tipo_medicao: 'vibracao_rms' }, gestor)).erro, undefined);
});

test('listar_ativos do técnico não traz acumulados de consumo', async () => {
  const r = await FERRAMENTAS.listar_ativos.executar({}, tecnico);
  assert.deepEqual(r.ativos[0].leituras.map(l => l.medicao), ['vibracao_rms']);
});

test('Gemini: o consultor que pede alertas recebe recusa, e nenhum dado operacional chega ao modelo', async () => {
  const corpos = [];
  const respostas = [
    { candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'listar_alertas', args: {} } }, { functionCall: { name: 'historico_medicao', args: { tipo_medicao: 'vibracao_rms' } } }] } }] },
    { candidates: [{ content: { role: 'model', parts: [{ text: 'Esses dados ficam com a gestão de facilities.' }] } }] },
  ];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, opcoes) => { corpos.push(opcoes.body); return { ok: true, status: 200, json: async () => respostas.shift() }; };
  try {
    const r = await perguntarLuna('Quais alertas estão abertos e como está a vibração?', [], consultor);
    assert.equal(r.texto, 'Esses dados ficam com a gestão de facilities.');
  } finally {
    globalThis.fetch = original;
  }
  const tudo = corpos.join('\n');
  assert.doesNotMatch(tudo, new RegExp(ALERTA_SECRETO), 'título do alerta não vai ao Gemini');
  assert.match(tudo, /ferramenta não liberada para este perfil/);
  assert.match(tudo, /medição fora da visão deste perfil/);
  assert.doesNotMatch(tudo, /disponibilidade_percentual|"dispositivos"|vazamento_detectado","sensor/);
  const declarado = JSON.parse(corpos[0]).tools[0].functionDeclarations.map(d => d.name);
  assert.deepEqual(declarado, ['resumo_indicadores', 'historico_medicao']);
});

test('Técnico: só os prédios dele (alertas, ativos e histórico) e sem o detalhe do fluxo', async () => {
  const tec = { nome: 'Carlos', perfil: 'tecnico', predios: ['Bancada'] };
  assert.ok(!FERRAMENTAS_DO_PERFIL.tecnico.includes('saude_fluxo'), 'detalhe do fluxo é do gestor');
  const al = await FERRAMENTAS.listar_alertas.executar({}, tec);
  assert.deepEqual(al.alertas.map(a => a.predio), ['Bancada']);
  assert.equal((await FERRAMENTAS.listar_alertas.executar({}, gestor)).total, 2, 'gestor vê todos');
  await FERRAMENTAS.historico_medicao.executar({ tipo_medicao: 'vibracao_rms' }, tec);
  assert.deepEqual(historicoPorAtivos.at(-1), ['a-bancada'], 'histórico só dos ativos do prédio');
  await FERRAMENTAS.historico_medicao.executar({ tipo_medicao: 'vibracao_rms' }, gestor);
  assert.equal(historicoPorAtivos.at(-1), null, 'gestor sem filtro');
});
