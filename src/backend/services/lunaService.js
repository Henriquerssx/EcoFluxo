// Luna: agente de IA da plataforma, com o Google Gemini.
// O navegador manda a pergunta; o backend chama o Gemini com ferramentas que consultam os dados reais
// (painel, ativos, alertas, histórico de medições e saúde do fluxo). O Gemini decide quais usar,
// recebe os resultados e escreve a resposta. A chave fica só aqui no servidor.
import { config, faltando } from '../config/index.js';
import { montarVisaoGeral } from './visaoGeralService.js';
import { montarAtivos } from './ativosService.js';
import { montarAlertas } from './alertasService.js';
import { estadoMqtt } from './mqttService.js';
import { estadoIngestao, tamanhoFila } from './ingestaoService.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import { siteDoAtivo } from '../models/ativo.js';
import { GRUPOS } from '../models/consolidacao.js';
import { NOME_PERFIL } from '../models/sessao.js';

const URL_API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MAX_PASSOS = 6;           // rodadas de ferramentas antes de exigir a resposta
const TEMPO_LIMITE_MS = 15000;
const MEDICOES = Object.values(GRUPOS).flatMap(g => g.medicoes);
// Medições de consumo (indicadores ESG) e as que só servem de indicador (acumulados).
const CONSUMO = ['energia_acumulada', 'potencia_ativa', 'volume_acumulado', 'volume_periodo', 'vazao_instantanea'];
const SO_INDICADORES = ['energia_acumulada', 'volume_acumulado', 'volume_periodo'];

/**
 * Medições que cada perfil pode consultar (RF01, Quadro 3): o consultor só vê consumo; o técnico só
 * as operacionais (sem os acumulados de consumo, que são indicadores); o gestor, todas.
 */
export const MEDICOES_DO_PERFIL = {
  gestor: MEDICOES,
  consultor: MEDICOES.filter(m => CONSUMO.includes(m)),
  tecnico: MEDICOES.filter(m => !SO_INDICADORES.includes(m)),
};
const podeMedir = (usuario, tipo) => (MEDICOES_DO_PERFIL[usuario?.perfil] ?? []).includes(tipo);

export const lunaConfigurada = () => faltando('gemini').length === 0;

// Horário de Brasília legível para o modelo (o banco guarda em UTC).
// Formato curto e sem ambiguidade para o modelo repetir: "18/11 às 16:54".
function brt(iso) {
  if (!iso) return null;
  const p = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: config.fusoHorario, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return p.day + '/' + p.month + ' às ' + p.hour + ':' + p.minute;
}
const r2 = v => (v === null || v === undefined ? null : Math.round(Number(v) * 100) / 100);

const SISTEMA = `Você é a Luna, assistente de dados da plataforma EcoFluxo (HydroVolt, para a JLL).
A plataforma monitora uma bancada de testes com um ESP32 que publica, a cada 10 segundos, pelo broker MQTT (EMQX Cloud), leituras gravadas no banco (Supabase). As leituras são consolidadas em quatro ativos:
- Caixa d'água: vazão, volume no ciclo e volume acumulado (sensor YF-S201) e vazamento (sensor de nível no piso);
- Caixa de energia: corrente (SCT-013), tensão (ZMPT101B), potência ativa e energia acumulada;
- Ar-condicionado: temperatura e umidade do ambiente (AHT10); ele se relaciona com a presença de pessoas e com o consumo de energia;
- Presença de pessoas: passagens contadas pelo sensor a laser VL53L0X.
Um ativo fica Desconectado após 3 ciclos (30 s) sem leitura. Leituras com falha de sensor (marcadas pelo firmware ou fora da faixa física do sensor) ficam fora dos totais e não geram alerta.
A plataforma gera alertas sozinha: cada leitura válida é comparada com os limites do ativo (cadastrados pela gestão ou, sem cadastro, os das normas ABNT e ANEEL); a partir do limite de atenção, abre um alerta de Atenção; a partir do crítico, Crítico. O técnico do prédio atende: aberto, em atendimento e resolvido (com o número da OS da JLL). Sem atendimento no prazo, o alerta passa a Crítico. Avisos são informativos (bancada sem comunicação e avisos da gestão).

Regras:
- Antes de citar qualquer número, use as ferramentas para buscar o dado. Nunca invente valores; se o dado não existir, diga isso.
- Responda em português do Brasil, em texto corrido, sem markdown, sem listas, sem asteriscos e sem emojis, porque a resposta também é lida em voz alta.
- Responda só o que foi perguntado, em 1 ou 2 frases curtas. Não acrescente recomendações, explicações sobre o significado do dado, sugestões de próxima verificação nem o estado da conexão do dispositivo, a menos que a pessoa peça (por exemplo: "por quê?", "o que fazer?", "explique", "está tudo bem?").
- Escreva os números com algarismos, vírgula decimal e unidade (ex.: 11,1 Wh; 26,1 °C; "nas últimas 24 h"), nunca por extenso. Diga quando a leitura foi feita no formato "18/11 às 16:54", sem segundos.
- Você fala com o cliente final, não com a equipe técnica: não cite broker, MQTT, banco de dados, Supabase, backend, nomes de ferramentas, códigos de medição (como energia_acumulada) nem STATUS_SENSOR_FAULT. Diga "a bancada", "a plataforma", "o medidor de energia" e "falha de leitura do sensor".
- Se a pergunta não tiver relação com a plataforma, responda em uma frase e ofereça ajuda com os dados.`;

const consumo24h = (c, k, un) => (c ? { total: r2(c.total * k), unidade: un, total_24h_anteriores: r2(c.anterior * k), variacao_percentual: r2(c.variacao), pico: { hora: c.pico.rotulo, valor: r2(c.pico.valor * k) }, por_hora: c.porHora.filter(p => p.valor > 0).map(p => ({ hora: p.rotulo, valor: r2(p.valor * k) })) } : null);

/** O técnico só vê os prédios dele (app_metadata.predios); os outros perfis veem todos. */
const doEscopo = (usuario, predio) => usuario?.perfil !== 'tecnico' || (usuario.predios ?? []).includes(predio);
async function ativosDoEscopo(usuario) {
  if (usuario?.perfil !== 'tecnico') return null;
  return (await ativosRepo.listarComLocal()).filter(a => doEscopo(usuario, siteDoAtivo(a))).map(a => a.id);
}

/*
 * Ferramentas que o Gemini pode chamar. Cada uma devolve um JSON compacto e recebe o usuário da
 * sessão: além da lista de ferramentas do perfil, cada uma filtra o que devolve pelo perfil. Assim,
 * nenhum dado fora da visão do perfil chega ao contexto do modelo (o prompt não é a barreira).
 */
export const FERRAMENTAS = {
  resumo_indicadores: {
    descricao: 'Indicadores de consumo: energia e água das últimas 24 h (total, comparação com as 24 h anteriores, pico e consumo por hora), quantidade de leituras válidas e a última leitura de cada medição de consumo.',
    async executar(_args, usuario) {
      const d = await montarVisaoGeral('all');
      return {
        agora: brt(new Date().toISOString()),
        edificio: d.sites[0]?.nome ?? 'Bancada de testes',
        energia_24h: consumo24h(d.energia, 1000, 'Wh'),
        agua_24h: consumo24h(d.agua, 1000, 'L'),
        leituras_24h: d.leituras24h,
        ultimas_medicoes_de_consumo: d.medicoes.filter(m => podeMedir(usuario, m.medicao)).map(m => ({ medicao: m.medicao, valor: r2(m.valor), unidade: m.unidade, valida: m.status === 'STATUS_NORMAL', em: brt(m.em) })),
      };
    },
  },
  resumo_painel: {
    descricao: 'Resumo da Visão geral: consumo de energia e água das últimas 24 h (total, variação e consumo por hora), leituras recebidas, disponibilidade dos ativos, alertas abertos, dispositivos e a última leitura de cada medição.',
    async executar(_args, usuario) {
      const d = await montarVisaoGeral('all');
      return {
        agora: brt(new Date().toISOString()),
        edificio: d.sites[0]?.nome ?? 'Bancada de testes',
        energia_24h: consumo24h(d.energia, 1000, 'Wh'),
        agua_24h: consumo24h(d.agua, 1000, 'L'),
        leituras_24h: d.leituras24h,
        disponibilidade_percentual: r2(d.disponibilidade.percentual),
        ativos_fora_do_normal: d.disponibilidade.foraDoNormal,
        alertas: { abertos: d.alertas.abertos, criticos: d.alertas.criticos, pendentes: d.alertas.pendentes },
        dispositivos: d.dispositivos.map(x => ({ codigo: x.codigo, estado: x.estado, ultimo_contato: brt(x.ultimoContato), ciclo_s: x.cicloS })),
        ultimas_medicoes: d.medicoes.filter(m => podeMedir(usuario, m.medicao)).map(m => ({ medicao: m.medicao, sensor: m.sensor, valor: r2(m.valor), unidade: m.unidade, status: m.status, em: brt(m.em) })),
      };
    },
  },
  listar_ativos: {
    descricao: 'Lista os ativos (caixa d\'água, caixa de energia, ar-condicionado, presença de pessoas) com estado, última comunicação, a última leitura de cada sensor e as leituras relacionadas.',
    async executar(_args, usuario) {
      const a = await montarAtivos();
      const leitura = m => ({ medicao: m.medicao, sensor: m.sensor, valor: r2(m.valor), unidade: m.unidade, status: m.status, em: brt(m.em) });
      return {
        ativos: a.ativos.filter(x => doEscopo(usuario, x.site)).map(x => ({
          codigo: x.codigo, nome: x.nome, grupo: x.grupo, estado: x.estado, tier_1: x.tier1, local: [x.site, x.local].filter(Boolean).join(' · '),
          ultima_comunicacao: brt(x.ultimaComunicacao), alertas_abertos: x.alertasAbertos,
          leituras: x.medicoes.filter(m => podeMedir(usuario, m.medicao)).map(leitura),
          relacionadas: (x.relacionadas ?? []).filter(m => podeMedir(usuario, m.medicao)).map(m => ({ ...leitura(m), ativo: m.ativo })),
        })),
      };
    },
  },
  listar_alertas: {
    descricao: 'Lista os alertas e avisos dos últimos 30 dias, com nível, tipo (alerta ou aviso), situação, ativo, prédio e há quanto tempo.',
    async executar(_args, usuario) {
      const a = await montarAlertas();
      const lista = a.alertas.filter(x => doEscopo(usuario, x.predio));
      return { total: lista.length, alertas: lista.slice(0, 20).map(x => ({ titulo: x.titulo, tipo: x.tipo, nivel: x.nivel, situacao: x.situacao, ativo: x.ativo, codigo: x.codigo, predio: x.predio, ha_minutos: x.haMin, leitura: x.leitura })) };
    },
  },
  historico_medicao: {
    descricao: 'Histórico de uma medição em um período: mínimo, máximo, média, última leitura, quantidade de leituras e de falhas de sensor, e alguns pontos ao longo do tempo. Use para tendências, médias e comparações.',
    parametros: {
      type: 'object',
      properties: {
        // O enum vai com a lista do perfil (declaracoes); aqui fica a lista completa.
        tipo_medicao: { type: 'string', enum: MEDICOES, description: 'Medição a consultar.' },
        minutos: { type: 'integer', description: 'Janela, em minutos, até agora (de 5 a 1440). Padrão: 60.' },
      },
      required: ['tipo_medicao'],
    },
    async executar({ tipo_medicao, minutos }, usuario) {
      if (!MEDICOES.includes(tipo_medicao)) return { erro: 'medição desconhecida' };
      if (!podeMedir(usuario, tipo_medicao)) return { erro: 'medição fora da visão deste perfil' };
      const janela = Math.min(1440, Math.max(5, Number(minutos) || 60));
      const linhas = await telemetriaRepo.leiturasDaMedicao(tipo_medicao, new Date(Date.now() - janela * 60000).toISOString(), 5000, await ativosDoEscopo(usuario));
      const validas = linhas.filter(l => l.status === 'STATUS_NORMAL').map(l => ({ v: Number(l.valor), em: l.recorded_at }));
      if (!validas.length) return { tipo_medicao, janela_minutos: janela, leituras: linhas.length, falhas: linhas.length, mensagem: 'sem leituras válidas no período' };
      const vs = validas.map(x => x.v);
      const passo = Math.max(1, Math.ceil(validas.length / 24));
      return {
        tipo_medicao, unidade: linhas[0].unidade, sensor: linhas[0].sensor_id, janela_minutos: janela,
        leituras: linhas.length, falhas_de_sensor: linhas.length - validas.length,
        // Leituras reenviadas do cartão sem relógio: a hora é reconstruída ou estimada pelo boot.
        leituras_com_hora_estimada: linhas.filter(l => l.hora_origem === 'estimada' || l.hora_origem === 'recepcao').length,
        minimo: r2(Math.min(...vs)), maximo: r2(Math.max(...vs)), media: r2(vs.reduce((a, b) => a + b, 0) / vs.length),
        primeira: { valor: r2(validas[0].v), em: brt(validas[0].em) },
        ultima: { valor: r2(validas.at(-1).v), em: brt(validas.at(-1).em) },
        pontos: validas.filter((_, i) => i % passo === 0).map(x => ({ em: brt(x.em), valor: r2(x.v) })),
      };
    },
  },
  saude_fluxo: {
    descricao: 'Estado do fluxo de dados: conexão do backend com o broker MQTT, mensagens recebidas, leituras gravadas, rejeitadas e na fila, e erros recentes.',
    async executar() {
      return {
        broker: { conectado: estadoMqtt.conectado, mensagens: estadoMqtt.mensagens, ultima_mensagem: brt(estadoMqtt.ultimaMensagem), erro: estadoMqtt.erro },
        ingestao: { recebidas: estadoIngestao.recebidas, gravadas: estadoIngestao.gravadas, rejeitadas: estadoIngestao.rejeitadas, na_fila: tamanhoFila(), ultima_gravacao: brt(estadoIngestao.ultimaGravacao), ultimo_erro: estadoIngestao.ultimoErro, dispositivos_nao_cadastrados: estadoIngestao.naoCadastrados },
      };
    },
  },
};

// Controle de acesso por perfil (RF01): cada perfil só consulta os dados da própria visão.
// A primeira ferramenta da lista vai junto com a pergunta (resposta mais rápida).
export const FERRAMENTAS_DO_PERFIL = {
  gestor: ['resumo_painel', 'listar_ativos', 'listar_alertas', 'historico_medicao', 'saude_fluxo'],
  consultor: ['resumo_indicadores', 'historico_medicao'],
  // O detalhe do fluxo (broker, ingestão) é do gestor, como /api/saude.
  tecnico: ['listar_ativos', 'listar_alertas', 'historico_medicao'],
};
const FOCO = {
  gestor: 'Essa pessoa acompanha toda a operação: consumo, ativos, alertas e o fluxo de dados.',
  consultor: 'Essa pessoa acompanha os indicadores de consumo de energia e de água. Ela não tem acesso ao estado dos ativos, aos alertas, às medições operacionais (temperatura, umidade, vibração, vazamento, tensão, corrente, presença) nem ao fluxo de dados: se perguntar sobre isso, diga só que esses dados ficam com a gestão de facilities e com a manutenção. Não diga que a plataforma não mede esses dados.',
  tecnico: 'Essa pessoa atende a fila de campo dos prédios dela: estado dos ativos, alertas e leituras dos sensores. Ela não tem acesso aos indicadores de consumo: se perguntar sobre isso, diga que esses dados ficam com a gestão de facilities e com a consultoria ESG.',
};
/** Declarações para o Gemini; no histórico, o enum de medições é só o do perfil. */
export function declaracoes(nomes, perfil) {
  return nomes.map(name => {
    const f = FERRAMENTAS[name];
    let parameters = f.parametros;
    if (name === 'historico_medicao') {
      parameters = structuredClone(f.parametros);
      parameters.properties.tipo_medicao.enum = MEDICOES_DO_PERFIL[perfil] ?? [];
    }
    return { name, description: f.descricao, ...(parameters ? { parameters } : {}) };
  });
}
const sistemaDo = u => SISTEMA + '\n\nVocê está conversando com ' + (u?.nome ?? 'a equipe') + ' (' + (NOME_PERFIL[u?.perfil] ?? 'usuário da plataforma') + '). ' + (FOCO[u?.perfil] ?? '');
const FONTE = { resumo_painel: 'painel', resumo_indicadores: 'indicadores', listar_ativos: 'ativos', listar_alertas: 'alertas', historico_medicao: 'histórico', saude_fluxo: 'fluxo de dados' };

// Se o modelo configurado estiver sobrecarregado ou fora do ar, a Luna tenta estes, nesta ordem
// (os "lite" costumam responder mesmo quando os maiores estão lotados).
const MODELOS_RESERVA = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const PAUSA_MODELO_MS = 120000;     // modelo que falhou fica de fora por 2 min
const indisponivelAte = new Map();
const espera = ms => new Promise(r => setTimeout(r, ms));
// Sobrecarga (429/503), erro interno (500) e falha de rede valem nova tentativa; chave ou pedido inválidos, não.
const temporario = err => err.name === 'TimeoutError' || err.name === 'TypeError' || [429, 500, 503].includes(err.statusGemini);

async function chamarModelo(modelo, contents, pedido) {
  const r = await fetch(URL_API + encodeURIComponent(modelo) + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.chave },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: pedido.sistema }] },
      contents,
      tools: [{ functionDeclarations: pedido.declaracoes }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 400 },
    }),
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  const j = await r.json().catch(() => ({}));
  // Só a mensagem do Google: a chave nunca vai para o log nem para o navegador.
  if (!r.ok) throw Object.assign(new Error('Gemini: ' + (j.error?.message ?? 'HTTP ' + r.status)), { status: 502, statusGemini: r.status });
  return j;
}

/**
 * Chama o Gemini com novas tentativas e modelos de reserva. Com `fixo`, usa só aquele modelo (as
 * rodadas seguintes de uma mesma resposta continuam no modelo que já respondeu).
 * @returns {Promise<{ resp: object, modelo: string }>}
 */
async function chamarGemini(contents, fixo, pedido) {
  const todos = [...new Set([config.gemini.modelo, ...MODELOS_RESERVA])];
  const agora = Date.now();
  // Primeiro os modelos que não falharam há pouco; se todos falharam, tenta todos de novo.
  const livres = todos.filter(m => (indisponivelAte.get(m) ?? 0) <= agora);
  const modelos = fixo ? [fixo] : (livres.length ? livres : todos);
  let ultimoErro;
  for (const modelo of modelos) {
    try {
      const resp = await chamarModelo(modelo, contents, pedido);
      indisponivelAte.delete(modelo);
      return { resp, modelo };
    } catch (err) {
      ultimoErro = err;
      if (!temporario(err)) throw err;
      indisponivelAte.set(modelo, Date.now() + PAUSA_MODELO_MS);
      console.warn('[luna] ' + modelo + ' indisponível (' + err.message.slice(0, 70) + '); tentando o próximo modelo');
      if (fixo) { await espera(800); return chamarGemini(contents, undefined, pedido); }
    }
  }
  if (ultimoErro?.name === 'TypeError') throw Object.assign(new Error('Sem conexão com o Gemini.'), { status: 502 });
  throw Object.assign(new Error('Os modelos do Gemini estão sobrecarregados agora. Tente de novo em instantes.'), { status: 503 });
}

/** Tira marcações de markdown que atrapalham a leitura em voz alta. */
const limpar = t => t.replace(/\*\*?|__|`+|^#+\s*/gm, '').replace(/^\s*[-•]\s+/gm, '').replace(/\n{2,}/g, '\n').trim();

/**
 * Responde uma pergunta usando o Gemini e as ferramentas de dados.
 * @param {string} pergunta
 * @param {{ role: 'u'|'m', text: string }[]} historico  conversa anterior (curta)
 * @param {{ nome: string, perfil: string }} usuario  usuário da sessão: define as ferramentas liberadas
 */
export async function perguntarLuna(pergunta, historico = [], usuario) {
  if (!lunaConfigurada()) throw Object.assign(new Error('Luna sem IA: preencha GEMINI_API_KEY no .env do backend.'), { status: 503 });
  const contents = historico.map(m => ({ role: m.role === 'u' ? 'user' : 'model', parts: [{ text: m.text }] }));
  // O resumo do painel já vai junto com a pergunta: a maioria das respostas sai na primeira chamada,
  // sem a rodada extra de ferramenta (a fala começa mais cedo). As outras ferramentas continuam disponíveis.
  const liberadas = FERRAMENTAS_DO_PERFIL[usuario?.perfil] ?? [];
  if (!liberadas.length) throw Object.assign(new Error('Perfil sem acesso à Luna.'), { status: 403 });
  const pedido = { sistema: sistemaDo(usuario), declaracoes: declaracoes(liberadas, usuario.perfil) };
  const inicial = liberadas[0];
  let resumo = null;
  try { resumo = await FERRAMENTAS[inicial].executar({}, usuario); } catch { /* sem resumo: o modelo usa as ferramentas */ }
  const texto = resumo
    ? 'Dados atuais, já consultados agora com ' + inicial + ' (use-os sem chamar essa ferramenta de novo):\n' + JSON.stringify(resumo) + '\n\nPergunta: ' + pergunta
    : pergunta;
  contents.push({ role: 'user', parts: [{ text: texto }] });

  const usadas = resumo ? [inicial] : [];
  let historicoUsado = null, modeloUsado = null;
  for (let passo = 0; passo < MAX_PASSOS; passo++) {
    const { resp, modelo } = await chamarGemini(contents, modeloUsado, pedido);
    modeloUsado = modelo;
    const conteudo = resp.candidates?.[0]?.content;
    const partes = conteudo?.parts ?? [];
    const chamadas = partes.filter(p => p.functionCall);
    if (!chamadas.length) {
      const texto = limpar(partes.map(p => p.text ?? '').join(''));
      if (!texto) throw Object.assign(new Error('Gemini não devolveu resposta (' + (resp.candidates?.[0]?.finishReason ?? 'sem motivo') + ').'), { status: 502 });
      const cartoes = historicoUsado?.pontos?.length > 2
        ? [{ type: 'spark', title: historicoUsado.tipo_medicao.replace(/_/g, ' ') + ' (' + historicoUsado.unidade + ') · ' + historicoUsado.janela_minutos + ' min', values: historicoUsado.pontos.map(p => p.valor), peak: -1 }]
        : [];
      return { texto, fala: texto, fontes: [...new Set(usadas.map(n => FONTE[n] ?? n))], cartoes, modelo: modeloUsado };
    }
    // O modelo pediu dados: executa as ferramentas e devolve os resultados na conversa.
    contents.push(conteudo);
    const respostas = await Promise.all(chamadas.map(async ({ functionCall: { name, args } }) => {
      let resultado;
      try {
        resultado = liberadas.includes(name) ? await FERRAMENTAS[name].executar(args ?? {}, usuario) : { erro: 'ferramenta não liberada para este perfil' };
      } catch (err) {
        resultado = { erro: err.message };
      }
      usadas.push(name);
      if (name === 'historico_medicao' && !resultado.erro) historicoUsado = resultado;
      return { functionResponse: { name, response: { resultado } } };
    }));
    contents.push({ role: 'user', parts: respostas });
  }
  throw Object.assign(new Error('A Luna não chegou a uma resposta em ' + MAX_PASSOS + ' consultas.'), { status: 502 });
}
