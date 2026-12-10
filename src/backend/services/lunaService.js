// Luna: agente de IA da plataforma, com o Google Gemini.
// O navegador manda a pergunta, a tela aberta (contexto) e os ajustes da pessoa; o backend chama o
// Gemini com ferramentas que consultam os dados reais do perfil:
//   - gestor: painel, ativos, alertas e a ficha de cada um, histórico de medições, fluxo de dados e o
//     fechamento consolidado de ontem (D-1);
//   - consultor ESG: consumo das últimas 24 h, fechamento D-1, indicadores de sustentabilidade de cada
//     edifício (saúde dos dados, intensidades, índice inspirado no LEED) e histórico das medições de consumo;
//   - técnico: rotina de manutenção (fila na ordem de atendimento, por onde começar, o que ocorreu),
//     ficha de cada alerta, ativos e histórico das medições operacionais dos prédios dele.
// O Gemini decide quais usar, recebe os resultados e escreve a resposta. A chave fica só aqui.
// Toda resposta diz o período de referência dos dados (campo `periodo`): tempo real, com o horário da
// última leitura, uma janela de dias ou o consolidado D-1, com a data (teste de usabilidade, SP05).
import { createHash } from 'node:crypto';
import { config, faltando } from '../config/index.js';
import { montarVisaoGeral } from './visaoGeralService.js';
import { montarAtivos } from './ativosService.js';
import { montarAlertas } from './alertasService.js';
import { fichaDoAlerta, montarCampo } from './campoService.js';
import { montarComparacao } from './comparacaoService.js';
import * as fechamento from './fechamentoService.js';
import { estadoMqtt } from './mqttService.js';
import { estadoIngestao, tamanhoFila } from './ingestaoService.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import { siteDoAtivo } from '../models/ativo.js';
import { GRUPOS } from '../models/consolidacao.js';
import { NOME_PERFIL } from '../models/sessao.js';

const URL_API = 'https://generativelanguage.googleapis.com/v1beta/models/';
// Rodadas de ferramentas antes de exigir a resposta. Cada rodada é uma requisição ao Gemini: no plano
// gratuito, poucas e com os dados da tela já enviados junto (a maioria responde em 1).
const MAX_PASSOS = 4;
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
// Algarismos significativos: os valores da bancada são muito pequenos em kWh e m³ (ex.: 0,000067).
const sig = v => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(Number(v).toPrecision(4)));
// Dia civil AAAA-MM-DD como "08/12/2026" (data do fechamento D-1).
const dataBr = dia => (typeof dia === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dia) ? dia.slice(8, 10) + '/' + dia.slice(5, 7) + '/' + dia.slice(0, 4) : null);

const SISTEMA = `Você é a Luna, assistente de dados da plataforma EcoFluxo (HydroVolt, para a JLL).
A plataforma monitora uma bancada de testes com um ESP32 que publica, a cada 10 segundos, pelo broker MQTT (EMQX Cloud), leituras gravadas no banco (Supabase). As leituras são consolidadas em quatro ativos:
- Caixa d'água: vazão, volume no ciclo e volume acumulado (sensor YF-S201) e vazamento (sensor de nível no piso);
- Caixa de energia: corrente (SCT-013), tensão (ZMPT101B), potência ativa e energia acumulada;
- Ar-condicionado: temperatura e umidade do ambiente (AHT10) e vibração da carcaça (MPU-6050); ele se relaciona com a presença de pessoas e com o consumo de energia;
- Presença de pessoas: passagens contadas pelo sensor a laser VL53L0X.
Um ativo fica Desconectado após 3 ciclos (30 s) sem leitura. Leituras com falha de sensor (marcadas pelo firmware ou fora da faixa física do sensor) ficam fora dos totais e não geram alerta.
A plataforma gera alertas sozinha: cada leitura válida é comparada com os limites do ativo (cadastrados pela gestão ou, sem cadastro, os das normas ABNT e ANEEL); a partir do limite de atenção, abre um alerta de Atenção; a partir do crítico, Crítico. O técnico do prédio atende: aberto, em atendimento e resolvido (com o número da OS da JLL, que continua no sistema da JLL). Sem atendimento no prazo, o alerta passa a Crítico (escalonado). Avisos são informativos (bancada sem comunicação, cartão de memória e avisos da gestão).

Regras:
- Antes de citar qualquer número, use as ferramentas para buscar o dado. Nunca invente valores; se o dado não existir, diga isso.
- Responda em texto corrido, sem markdown, sem listas, sem asteriscos e sem emojis, porque a resposta também é lida em voz alta.
- Escreva os números com algarismos e unidade, nunca por extenso. Valores de energia abaixo de 1 kWh vão em Wh e de água abaixo de 1 m³ vão em litros. Diga quando a leitura foi feita no formato "18/11 às 16:54", sem segundos.
- Você fala com o cliente final, não com a equipe técnica: não cite broker, MQTT, banco de dados, Supabase, backend, nomes de ferramentas, ids, códigos de medição (como energia_acumulada) nem STATUS_SENSOR_FAULT. Diga "a bancada", "a plataforma", "o medidor de energia" e "falha de leitura do sensor".
- Diga sempre a que período o dado se refere: tempo real, com o horário da última leitura ("última leitura 18/11 às 16:54"); uma janela ("nas últimas 24 h", "nos últimos 30 dias"); ou o fechamento consolidado de ontem ("no fechamento de ontem, 17/11, D-1"). Perguntas sobre ontem ou o dia anterior inteiro usam o fechamento D-1.
- Se a pergunta não tiver relação com a plataforma, responda em uma frase e ofereça ajuda com os dados.`;

const consumo24h = (c, k, un) => (c ? { total: r2(c.total * k), unidade: un, total_24h_anteriores: r2(c.anterior * k), variacao_percentual: r2(c.variacao), pico: { hora: c.pico.rotulo, valor: r2(c.pico.valor * k) }, por_hora: c.porHora.filter(p => p.valor > 0).map(p => ({ hora: p.rotulo, valor: r2(p.valor * k) })) } : null);

/** Nível como a tela do técnico mostra: aviso (comunicação, cartão, sensor, gestão) que não é Crítico vira "aviso". */
const nivelNaTela = a => (a.nivel !== 'critico' && a.tipo === 'aviso' ? 'aviso' : a.nivel);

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
  fila_de_manutencao: {
    descricao: 'Rotina de manutenção do técnico: a fila de alertas e avisos abertos dos prédios dele, já na ordem de atendimento (Crítico primeiro; no mesmo nível, climatização/HVAC, depois ativo Tier 1, depois o mais antigo), com o motivo da ordem, o que está em atendimento, os ativos fora do normal, o que foi resolvido nas últimas 24 h e o primeiro da fila (por onde começar). Use para "por onde começo", "o que é mais crítico", "o que aconteceu" e "como está minha fila".',
    async executar(_args, usuario) {
      const [c, todos] = await Promise.all([montarCampo(usuario), montarAlertas()]);
      const motivos = a => [
        a.nivel === 'critico' ? (a.escalonado ? 'Crítico por falta de atendimento no prazo' : 'Crítico') : a.tipo === 'aviso' ? 'Aviso (informativo, sem urgência)' : 'Atenção',
        a.hvac ? 'climatização tem prioridade' : null,
        a.tier1 ? 'ativo Tier 1' : null,
        a.situacao === 'CONFIRMADO' ? 'já em atendimento' : 'aguardando atendimento',
        'aberto há ' + a.haMin + ' min',
      ].filter(Boolean);
      const item = (a, i) => ({
        id: a.id, ordem: i + 1, titulo: a.titulo, tipo: a.tipo, nivel: nivelNaTela(a), situacao: a.situacao, escalonado: a.escalonado,
        ativo: a.ativo, codigo_do_ativo: a.codigo, local: a.local, leitura_no_disparo: a.leitura, aberto_em: brt(a.criadoEm),
        motivo_da_ordem: motivos(a).join('; '),
      });
      const desde = Date.now() - 24 * 3600000;
      const resolvidos = todos.alertas.filter(a => doEscopo(usuario, a.predio) && a.situacao === 'RESOLVIDO' && a.resolvidoEm && new Date(a.resolvidoEm).getTime() >= desde);
      return {
        agora: brt(new Date().toISOString()),
        predios: c.predios,
        // Mesma regra da tela ("Comece por aqui" e destaque da Luna): o primeiro da fila sem atendimento;
        // com tudo em atendimento, o primeiro da fila. O que já está em atendimento segue na lista.
        por_onde_comecar: (() => { const i = c.alertas.findIndex(a => a.situacao === 'PENDENTE'); return c.alertas.length ? item(c.alertas[Math.max(0, i)], Math.max(0, i)) : null; })(),
        fila: c.alertas.slice(0, 10).map(item),
        totais: { abertos: c.alertas.length, aguardando: c.alertas.filter(a => a.situacao === 'PENDENTE').length, em_atendimento: c.alertas.filter(a => a.situacao === 'CONFIRMADO').length, criticos: c.alertas.filter(a => a.nivel === 'critico').length },
        ativos_fora_do_normal: c.ativos.filter(a => a.estado !== 'normal').map(a => ({ codigo: a.codigo, nome: a.nome, estado: a.estado, local: [a.site, a.local].filter(Boolean).join(' · '), ultima_comunicacao: brt(a.ultimaComunicacao) })),
        resolvidos_nas_ultimas_24h: resolvidos.slice(0, 6).map(a => ({ id: a.id, titulo: a.titulo, ativo: a.ativo, resolvido_em: brt(a.resolvidoEm) })),
      };
    },
  },
  ficha_alerta: {
    descricao: 'Ficha de um alerta: o que aconteceu (título, leitura no disparo, limite e norma de referência), a leitura mais recente da mesma medição (se já voltou ao normal), o histórico (aberto, escalonado, em atendimento, resolvido), quem atende, a correção registrada com a OS e as ocorrências anteriores do mesmo ativo. Use o id que vem da fila, da lista de alertas ou do contexto da tela.',
    parametros: { type: 'object', properties: { id: { type: 'string', description: 'id do alerta' } }, required: ['id'] },
    async executar({ id }, usuario) {
      let f;
      try { f = await fichaDoAlerta(String(id ?? ''), usuario, { todos: usuario?.perfil === 'gestor' }); }
      catch { return { erro: 'alerta não encontrado na visão deste perfil' }; }
      const a = f.alerta;
      const agora = f.leituras.find(l => l.medicao === a.medicao);
      const l = f.limiar;
      const passa = v => (l ? (l.sentido === 'abaixo' ? v < (l.atencao ?? l.critico) : v >= (l.atencao ?? l.critico)) : null);
      return {
        titulo: a.titulo, tipo: a.tipo, nivel: nivelNaTela(a), situacao: a.situacao, escalonado: a.escalonado,
        escalonado_por_tempo: a.escalonado && a.nivel === 'critico' && !!l && !!a.leitura && l.critico !== null && !(l.sentido === 'abaixo' ? a.leitura.valor < l.critico : a.leitura.valor >= l.critico),
        ativo: { codigo: f.ativo.codigo, nome: f.ativo.nome, tier_1: f.ativo.tier1, local: [f.ativo.edificio, f.ativo.local, f.ativo.andar].filter(Boolean).join(' · '), ultima_comunicacao: brt(f.ativo.ultimaComunicacao) },
        aberto_em: brt(a.criadoEm), aberto_ha_minutos: a.haMin,
        leitura_no_disparo: a.leitura, mensagem: a.mensagem,
        limite: l ? { atencao: l.atencao, critico: l.critico, sentido: l.sentido, referencia: l.fonte } : null,
        leitura_agora: agora && podeMedir(usuario, agora.medicao) ? { valor: r2(agora.valor), unidade: agora.unidade, valida: agora.status === 'STATUS_NORMAL', em: brt(agora.em), voltou_ao_normal: agora.status === 'STATUS_NORMAL' && l ? !passa(Number(agora.valor)) : null } : null,
        responsavel: a.responsavel ?? null,
        correcao_registrada: a.nota ? { os_jll: a.nota.os, descricao: a.nota.descricao } : null,
        resolvido_em: brt(a.resolvidoEm),
        historico: f.historico.map(h => ({ em: brt(h.em), evento: h.texto, por: h.por, detalhe: h.detalhe })),
        ocorrencias_anteriores_do_ativo: f.anteriores.map(o => ({ titulo: o.titulo, nivel: o.nivel, situacao: o.situacao, em: brt(o.criadoEm), correcao: o.nota?.descricao ?? null })),
        outras_leituras_do_ativo: f.leituras.filter(x => x !== agora && podeMedir(usuario, x.medicao)).slice(0, 8).map(x => ({ medicao: x.medicao, valor: r2(x.valor), unidade: x.unidade, valida: x.status === 'STATUS_NORMAL', em: brt(x.em) })),
      };
    },
  },
  indicadores_esg: {
    descricao: 'Saúde e desempenho de sustentabilidade de cada edifício num período (7, 30 ou 90 dias): área e ocupação (e se vêm do cadastro ou da referência Inteli), consumo de energia e água, intensidades (energia por ocupante, água por ocupante por dia, EUI e WUI anualizados), média por dia, dia de maior consumo, projeção para 12 meses, emissões de escopo 2 (se configuradas), qualidade dos dados (leituras válidas, dias com dados, falhas de sensor excluídas), o índice ponderado inspirado no LEED v4.1 O+M, a posição no ranking, os motivos de um edifício ficar fora do índice e os alertas de sustentabilidade (benchmark LEED, qualidade dos dados e tendência). Use para saúde do prédio, comparação, LEED, metas e relatório ESG.',
    // O Gemini só aceita enum em campos de texto: o período vai como "7", "30" ou "90".
    parametros: { type: 'object', properties: { dias: { type: 'string', enum: ['7', '30', '90'], description: 'Período em dias. Padrão: 30.' } } },
    async executar({ dias }) {
      const c = await montarComparacao([7, 30, 90].includes(Number(dias)) ? Number(dias) : 30);
      const dia = i => (c.inicioDosDias[i] ? brt(c.inicioDosDias[i]).slice(0, 5) : null);
      const consolidado = serie => {
        if (!serie?.length) return null;
        const total = serie.reduce((a, b) => a + b, 0);
        let k = 0; serie.forEach((v, i) => { if (v > serie[k]) k = i; });
        return { media_por_dia: sig(total / serie.length), maior_dia: { dia: dia(k), valor: sig(serie[k]) }, projecao_12_meses: sig((total * 365) / serie.length), dias_sem_consumo: serie.filter(v => v === 0).length };
      };
      return {
        periodo_dias: c.dias, atualizado_em: brt(c.atualizadoEm),
        metodologia: {
          indice: 'energia 33/48 (metade por m², metade por ocupante) e água 15/48 (litros por ocupante por dia); 100 = menor intensidade entre os edifícios elegíveis',
          elegibilidade: 'área e ocupação disponíveis, consumo medido, pelo menos 95% de leituras válidas, pelo menos 95% dos dias com dados e ao menos dois edifícios elegíveis',
          leed: 'a plataforma mede energia (33 pontos) e água (15 pontos) de forma contínua; experiência humana em parte (temperatura e umidade, sem CO2 e TVOC); transporte e resíduos ficam fora',
          fator_emissao_kg_co2e_por_kwh: c.metodologia.fatorEmissaoKgKwh,
          fonte_do_fator: c.metodologia.fonteFatorEmissao ?? null,
          benchmark: c.metodologia.benchmark ?? null,
          alertas: 'critérios de desempenho do LEED O+M contra o benchmark (Crítico: mais de 20% acima; Atenção: acima), qualidade e completude dos dados e tendência',
          faturas: 'o consultor confere faturas em Comparar edifícios > Validar fatura (tarifa efetiva, desvio da tarifa contratada e do consumo medido)',
        },
        edificios: c.edificios.map(e => ({
          nome: e.nome, area_m2: e.areaM2, ocupantes: e.ocupantes, origem_area_ocupacao: e.referenciaCadastro ? 'referência Inteli (10.000 m² de campus e 452 alunos), sem cadastro no banco' : 'cadastro do edifício',
          energia_kwh: sig(e.energiaKwh), agua_m3: sig(e.aguaM3), emissoes_kg_co2e: sig(e.emissoesKgCo2e),
          energia_kwh_por_ocupante: sig(e.intensidades.kwhPorOcupante), agua_litros_por_ocupante_dia: sig(e.intensidades.litrosPorOcupanteDia),
          eui_kwh_m2_ano: sig(e.intensidades.euiAnualKwhM2), wui_m3_m2_ano: sig(e.intensidades.wuiAnualM3M2),
          energia_por_dia_kwh: consolidado(e.porDia.energia), agua_por_dia_m3: consolidado(e.porDia.agua),
          qualidade_dos_dados: { leituras_de_consumo: e.leituras.total, leituras_validas_percentual: e.qualidade.validas === null ? null : r2(e.qualidade.validas * 100), falhas_de_sensor_excluidas: e.leituras.falhas, dias_com_dados: Math.min(e.diasComDados.energia, e.diasComDados.agua), dias_no_periodo: c.dias },
          indice_ponderado: e.indice === null ? null : r2(e.indice), notas: e.notas ? { energia: r2(e.notas.energia), agua: r2(e.notas.agua) } : null,
          posicao: e.posicao, fora_do_indice_porque: e.motivos,
          alertas_de_sustentabilidade: (e.alertas ?? []).map(a => ({ nivel: a.nivel, criterio: a.criterio, alerta: a.titulo, detalhe: a.detalhe })),
        })),
      };
    },
  },
  diagnostico_ativo: {
    descricao: 'Diagnóstico de um ativo numa consulta só: estado, alertas abertos e, para cada medição do ativo, a tendência na janela (mínimo, máximo, média, primeira e última leitura, se está subindo, estável ou caindo) e as falhas de sensor. Inclui as leituras relacionadas (presença de pessoas e potência para o ar-condicionado) para correlacionar desgaste com consumo. Use para "o que está acontecendo com o ar-condicionado", "está piorando?", "por que esquentou?".',
    parametros: {
      type: 'object',
      properties: {
        codigo: { type: 'string', description: 'Código do ativo (ex.: HVAC-01, QUADRO-01, CAIXA-AGUA-01, PRESENCA-01).' },
        minutos: { type: 'integer', description: 'Janela, em minutos, até agora (de 15 a 1440). Padrão: 240.' },
      },
      required: ['codigo'],
    },
    async executar({ codigo, minutos }, usuario) {
      const lista = (await montarAtivos()).ativos.filter(x => doEscopo(usuario, x.site));
      const a = lista.find(x => String(x.codigo).toLowerCase() === String(codigo ?? '').trim().toLowerCase());
      if (!a) return { erro: 'ativo não encontrado na visão deste perfil', ativos_disponiveis: lista.map(x => x.codigo) };
      const janela = Math.min(1440, Math.max(15, Number(minutos) || 240));
      const desde = new Date(Date.now() - janela * 60000).toISOString();
      const tendencia = (tipo, linhas) => {
        const v = linhas.filter(l => l.status === 'STATUS_NORMAL').map(l => ({ v: Number(l.valor), em: l.recorded_at }));
        if (!v.length) return { medicao: tipo, leituras: linhas.length, falhas_de_sensor: linhas.length, mensagem: 'sem leituras válidas na janela' };
        const terco = Math.max(1, Math.floor(v.length / 3));
        const media = l => l.reduce((s, x) => s + x.v, 0) / l.length;
        const ini = media(v.slice(0, terco)), fim = media(v.slice(-terco));
        const variacao = ini === 0 ? (fim === 0 ? 0 : 100) : ((fim - ini) / Math.abs(ini)) * 100;
        return {
          medicao: tipo, unidade: linhas[0].unidade, leituras: linhas.length, falhas_de_sensor: linhas.length - v.length,
          minimo: r2(Math.min(...v.map(x => x.v))), maximo: r2(Math.max(...v.map(x => x.v))), media: r2(media(v)),
          primeira: { valor: r2(v[0].v), em: brt(v[0].em) }, ultima: { valor: r2(v.at(-1).v), em: brt(v.at(-1).em) },
          tendencia: Math.abs(variacao) < 5 ? 'estável' : variacao > 0 ? 'subindo' : 'caindo', variacao_percentual: r2(variacao),
        };
      };
      const proprias = [...new Set(a.medicoes.map(m => m.medicao))].filter(m => podeMedir(usuario, m)).slice(0, 6);
      const relacionadas = [...new Set((a.relacionadas ?? []).map(m => m.medicao))].filter(m => podeMedir(usuario, m) && !proprias.includes(m)).slice(0, 3);
      // Leituras relacionadas só dos ativos de origem vinculados ao equipamento no mesmo local (ex.: a
      // presença e a energia da mesma sala do ar-condicionado), nunca de outro edifício com a mesma medição.
      const origemDe = m => [...new Set((a.relacionadas ?? []).filter(r => r.medicao === m && r.ativoId).map(r => r.ativoId))];
      const [p1, p2] = await Promise.all([
        Promise.all(proprias.map(async m => tendencia(m, await telemetriaRepo.leiturasDaMedicao(m, desde, 3000, [a.id])))),
        Promise.all(relacionadas.filter(m => origemDe(m).length).map(async m => ({
          ...tendencia(m, await telemetriaRepo.leiturasDaMedicao(m, desde, 3000, origemDe(m))),
          ativo_de_origem: (a.relacionadas ?? []).find(r => r.medicao === m)?.codigoAtivo ?? null,
        }))),
      ]);
      return {
        ativo: { codigo: a.codigo, nome: a.nome, estado: a.estado, tier_1: a.tier1, local: [a.site, a.local].filter(Boolean).join(' · '), ultima_comunicacao: brt(a.ultimaComunicacao), alertas_abertos: a.alertasAbertos },
        janela_minutos: janela, medicoes: p1, relacionadas: p2,
      };
    },
  },
  fechamento_d1: {
    descricao: 'Fechamento consolidado de ontem (D-1): energia (kWh) e água (m³) de cada edifício no dia anterior inteiro (00:00 a 24:00, horário de Brasília), emissões e custo estimados e se o dia ficou completo. Use para "ontem", "o dia anterior", "fechamento" ou "consolidado".',
    async executar() {
      const f = await fechamento.listarFechamentos(1);
      const d = f.fechamentos?.[0];
      if (!d) return { dia: dataBr(f.referencia), mensagem: 'ainda não há fechamento de ontem' };
      // Dia incompleto com total zero é falta de leitura (bancada desligada), não consumo zero: vai como
      // null, para a Luna dizer "sem dados" em vez de "0 Wh".
      const valor = (v, completo, f) => (!completo && !v ? null : f(v));
      const linha = (x, c) => {
        const energia = valor(x.energiaKwh, c.energia, sig), agua = valor(x.aguaM3, c.agua, sig);
        return { energia_kwh: energia, agua_m3: agua, emissao_kg_co2e: energia === null ? null : r2(x.emissaoKg), custo_energia_reais: energia === null ? null : r2(x.custoEnergia), custo_agua_reais: agua === null ? null : r2(x.custoAgua) };
      };
      const total = linha(d.total, d.completo);
      return {
        dia: dataBr(d.dia), fechado_em: brt(d.fechadoEm), dia_completo: d.completo,
        ...(total.energia_kwh === null && total.agua_m3 === null ? { mensagem: 'sem leituras no dia: a bancada não enviou dados suficientes para fechar o consumo de ontem' } : {}),
        total,
        edificios: d.edificios.map(e => ({ nome: e.nome, ...linha(e, e.completo), dia_completo: e.completo })),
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
  gestor: ['resumo_painel', 'listar_ativos', 'listar_alertas', 'ficha_alerta', 'diagnostico_ativo', 'historico_medicao', 'saude_fluxo', 'fechamento_d1'],
  // Indicadores ESG ficam só com o consultor (decisão do grupo, como as telas Comparar e Exportar).
  // Fechamento D-1 com o gestor e o consultor, como a rota /api/fechamentos.
  consultor: ['resumo_indicadores', 'indicadores_esg', 'historico_medicao', 'fechamento_d1'],
  // O detalhe do fluxo (broker, ingestão) é do gestor, como /api/saude.
  tecnico: ['fila_de_manutencao', 'ficha_alerta', 'diagnostico_ativo', 'listar_alertas', 'listar_ativos', 'historico_medicao'],
};
/** Objetivo de cada perfil: o que a Luna prioriza ao responder (documentado no README). */
export const FOCO = {
  gestor: 'Essa pessoa coordena a operação de facilities: consumo, ativos, alertas e o fluxo de dados. Priorize o que pede decisão agora (alertas críticos, ativos sem comunicação, escalonamentos) e o resumo do dia.',
  consultor: 'Essa pessoa é consultora de sustentabilidade ESG: quer entender a saúde e o desempenho de cada prédio para metas de descarbonização, relatórios ESG e certificações como o LEED. Ao falar de desempenho, use a intensidade (por ocupante e por m²) antes do total, diga se o dado é confiável (leituras válidas e dias com dados) e, quando o prédio estiver fora do índice, explique o motivo. Ela não tem acesso ao estado dos ativos, aos alertas, às medições operacionais (temperatura, umidade, vibração, vazamento, tensão, corrente, presença) nem ao fluxo de dados: se perguntar sobre isso, diga só que esses dados ficam com a gestão de facilities e com a manutenção. Não diga que a plataforma não mede esses dados.',
  tecnico: 'Essa pessoa é técnica de manutenção e atende a fila de campo dos prédios dela, muitas vezes no celular e de luvas. Ajude na rotina: o que é mais crítico, por onde começar (a fila já vem na ordem de atendimento: Crítico, climatização, Tier 1, mais antigo), o que aconteceu com cada alerta e o que verificar no ativo. Seja direta e prática; diga o ativo e o local. Use os três níveis da plataforma, com a mesma palavra: Crítico (agir agora), Atenção (verificar hoje) e Aviso (informativo, sem urgência: comunicação, cartão microSD, falha de sensor e aviso da gestão). A plataforma não abre nem fecha OS: a OS fica no sistema da JLL, e o técnico registra na plataforma só a correção e o número da OS. Ela não tem acesso aos indicadores de consumo: se perguntar sobre isso, diga que esses dados ficam com a gestão de facilities e com a consultoria ESG.',
};

/* ---------- Contexto da tela e ajustes da pessoa ---------- */
const TELAS = {
  visao: 'Visão geral', ativos: 'Ativos', alertas: 'Central de alertas', limites: 'Limites de alerta', fechamento: 'Fechamento de ontem',
  indicadores: 'Indicadores de consumo', comparar: 'Comparar edifícios', faturas: 'Validar fatura', exportar: 'Exportar dados',
  inicio: 'Início do app de campo', 'campo-alertas': 'Fila de alertas do app de campo', conta: 'Conta', ficha: 'Ficha do alerta',
};
const ID_ALERTA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Só valores conhecidos: o contexto informa a tela, nunca amplia o que o perfil pode ver. */
export function contextoValido(c) {
  const tela = typeof c?.tela === 'string' && Object.hasOwn(TELAS, c.tela) ? c.tela : null;
  const alertaId = typeof c?.alertaId === 'string' && ID_ALERTA.test(c.alertaId) ? c.alertaId : null;
  return { tela, alertaId };
}
/** Ajustes da Luna escolhidos pela pessoa (painel > Luna > ajustes). Texto livre só no tratamento, e filtrado. */
export function preferenciasValidas(p) {
  const tratamento = typeof p?.tratamento === 'string' ? p.tratamento.replace(/[^\p{L} '.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30) : '';
  return {
    estilo: p?.estilo === 'detalhada' ? 'detalhada' : 'curta',
    recomendacoes: p?.recomendacoes === true,
    idioma: p?.idioma === 'en' ? 'en' : 'pt',
    tratamento,
  };
}

/** Instruções do sistema: base + perfil + ajustes da pessoa + tela aberta. */
export function sistemaDo(u, prefs = preferenciasValidas({}), ctx = contextoValido({})) {
  const nome = prefs.tratamento || u?.nome || 'a equipe';
  const partes = [SISTEMA, '', 'Você está conversando com ' + nome + ' (' + (NOME_PERFIL[u?.perfil] ?? 'usuário da plataforma') + '). ' + (FOCO[u?.perfil] ?? '')];
  partes.push(prefs.idioma === 'en'
    ? 'Answer in English (en-US), keeping all the rules above (plain text, units, no internal names). Dates in the format "11/18 at 16:54".'
    : 'Responda em português do Brasil, com vírgula decimal.');
  partes.push(prefs.estilo === 'detalhada'
    ? 'Tamanho: responda em até 4 frases curtas, explicando o que o dado significa para essa pessoa.'
    : 'Tamanho: responda só o que foi perguntado, em 1 ou 2 frases curtas. Não acrescente explicações sobre o significado do dado nem o estado da conexão do dispositivo, a menos que a pessoa peça (por exemplo: "por quê?", "explique", "está tudo bem?").');
  partes.push(prefs.recomendacoes
    ? 'Quando fizer sentido, termine com uma recomendação prática do próximo passo (uma frase).'
    : 'Não acrescente recomendações nem sugestões de próxima verificação, a menos que a pessoa peça ("o que fazer?", "por onde começo?").');
  if (prefs.tratamento) partes.push('Chame a pessoa de ' + prefs.tratamento + '.');
  if (ctx.tela) partes.push('A pessoa está na tela "' + TELAS[ctx.tela] + '" da plataforma: perguntas como "isto", "este alerta" ou "aqui" se referem ao que essa tela mostra.');
  return partes.join('\n');
}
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
const FONTE = { resumo_painel: 'painel', resumo_indicadores: 'indicadores', indicadores_esg: 'indicadores ESG', listar_ativos: 'ativos', listar_alertas: 'alertas', ficha_alerta: 'ficha do alerta', fila_de_manutencao: 'fila de manutenção', diagnostico_ativo: 'diagnóstico do ativo', historico_medicao: 'histórico', saude_fluxo: 'fluxo de dados', fechamento_d1: 'fechamento D-1' };

/** Ferramentas consultadas antes da pergunta (resposta mais rápida), conforme o perfil e a tela. */
function consultasIniciais(perfil, ctx, liberadas) {
  const lista = [];
  if (ctx.alertaId && liberadas.includes('ficha_alerta')) lista.push(['ficha_alerta', { id: ctx.alertaId }]);
  if (perfil === 'consultor' && (ctx.tela === 'comparar' || ctx.tela === 'exportar')) lista.push(['indicadores_esg', { dias: 30 }]);
  else if (ctx.tela === 'fechamento' && liberadas.includes('fechamento_d1')) lista.push(['fechamento_d1', {}]);
  else lista.push([liberadas[0], {}]);
  return lista;
}

/* ---------- Cartões da resposta (aparecem abaixo do texto) ---------- */
const TOM_NIVEL = { critico: 'atencao', atencao: 'atencao', aviso: 'normal', desconectado: 'desconectado' };
const escalaEnergia = kwh => (kwh === null ? ['—', ''] : Math.abs(kwh) < 1 ? [String(sig(kwh * 1000)).replace('.', ','), 'Wh'] : [String(sig(kwh)).replace('.', ','), 'kWh']);
const escalaLitros = l => (l === null ? ['—', ''] : Math.abs(l) < 1 ? [String(sig(l * 1000)).replace('.', ','), 'mL'] : [String(sig(l)).replace('.', ','), 'L']);
function cartoesDe(resultados) {
  const cartoes = [];
  const fila = resultados.fila_de_manutencao;
  if (fila?.fila?.length) {
    cartoes.push({ type: 'list', items: fila.fila.slice(0, 5).map(a => ({
      level: TOM_NIVEL[a.nivel] ?? 'normal', icon: a.situacao === 'CONFIRMADO' ? 'wrench' : a.nivel === 'critico' ? 'oct' : a.nivel === 'aviso' ? 'info' : 'tri',
      title: a.ordem + '. ' + a.titulo, sub: a.ativo + (a.local ? ' · ' + a.local : '') + ' · ' + (a.situacao === 'CONFIRMADO' ? 'em atendimento' : 'aguardando'),
    })) });
  }
  const ficha = resultados.ficha_alerta;
  if (ficha && !ficha.erro && ficha.historico?.length) {
    cartoes.push({ type: 'list', items: ficha.historico.slice(-4).map(h => ({ level: 'normal', icon: 'clock', title: h.evento, sub: (h.em ?? '') + ' · ' + h.por })) });
  }
  const esg = resultados.indicadores_esg;
  const e = esg?.edificios?.[0];
  if (e) {
    const [ev, eu] = escalaEnergia(e.energia_kwh_por_ocupante);
    const [av, au] = escalaLitros(e.agua_litros_por_ocupante_dia);
    cartoes.push({ type: 'kpis', items: [
      ['Energia/ocupante', ev, eu], ['Água/ocupante·dia', av, au],
      ['Leituras válidas', e.qualidade_dos_dados.leituras_validas_percentual === null ? '—' : String(e.qualidade_dos_dados.leituras_validas_percentual).replace('.', ','), '%'],
      ['Índice', e.indice_ponderado === null ? '—' : String(e.indice_ponderado).replace('.', ','), ''],
    ] });
  }
  return cartoes;
}

/* ---------- Ações: botões que navegam pela plataforma (não gastam chamada ao Gemini) ---------- */
const TELAS_DO_PERFIL = { gestor: ['visao', 'ativos', 'alertas', 'limites', 'fechamento'], consultor: ['indicadores', 'comparar', 'faturas', 'exportar'], tecnico: [] };
const NOME_ACAO = { alertas: 'Abrir a Central de alertas', comparar: 'Abrir Comparar edifícios', exportar: 'Exportar o relatório (Excel ou CSV)', ativos: 'Abrir Ativos', fechamento: 'Abrir o Fechamento de ontem' };
/** Até 3 ações para o perfil, a partir dos dados usados na resposta; só telas que o perfil acessa. */
export function acoesDe(resultados, perfil, ctx = contextoValido({})) {
  const acoes = [];
  const ir = tela => { if ((TELAS_DO_PERFIL[perfil] ?? []).includes(tela) && ctx.tela !== tela) acoes.push({ tipo: 'ir', tela, rotulo: NOME_ACAO[tela] }); };
  const abrirAlerta = (id, titulo) => { if (id && id !== ctx.alertaId) acoes.push({ tipo: 'abrir_alerta', alertaId: id, rotulo: 'Abrir: ' + titulo }); };
  const fila = resultados.fila_de_manutencao;
  if (fila?.por_onde_comecar) abrirAlerta(fila.por_onde_comecar.id, fila.por_onde_comecar.titulo);
  if (fila?.fila?.[1]) abrirAlerta(fila.fila[1].id, fila.fila[1].titulo);
  if (resultados.resumo_painel?.alertas?.abertos) ir('alertas');
  if (resultados.indicadores_esg) { ir('comparar'); ir('exportar'); }
  if (resultados.diagnostico_ativo?.ativo?.alertas_abertos) ir('alertas');
  if (resultados.fechamento_d1) ir('fechamento');
  return acoes.slice(0, 3);
}

/* ---------- Resumo sem IA: abertura da conversa e resposta quando a cota acaba ---------- */
const num = v => (v === null || v === undefined ? '—' : String(sig(v)).replace('.', ','));
const energiaTxt = kwh => (kwh === null || kwh === undefined ? '—' : Math.abs(kwh) < 1 ? num(kwh * 1000) + ' Wh' : num(kwh) + ' kWh');
const litrosTxt = l => (l === null || l === undefined ? '—' : Math.abs(l) < 1 ? num(l * 1000) + ' mL' : num(l) + ' L');
const NIVEL_TXT = { critico: 'Crítico', atencao: 'Atenção', aviso: 'Aviso', normal: 'Normal', desconectado: 'sem comunicação' };
const SITUACAO_TXT = { PENDENTE: 'aguardando atendimento', CONFIRMADO: 'em atendimento', RESOLVIDO: 'resolvido' };

function textoSemIA(perfil, r) {
  const frases = [];
  const f = r.ficha_alerta;
  if (f && !f.erro) {
    const disparo = f.leitura_no_disparo ? num(f.leitura_no_disparo.valor) + ' ' + (f.leitura_no_disparo.unidade ?? '') : null;
    frases.push(f.titulo + ' em ' + f.ativo.nome + ': ' + (NIVEL_TXT[f.nivel] ?? f.nivel) + (f.escalonado_por_tempo ? ' por falta de atendimento' : '') + ', ' + (SITUACAO_TXT[f.situacao] ?? f.situacao) + '.'
      + (disparo ? ' Disparou com ' + disparo.trim() + '.' : '')
      + (f.leitura_agora ? ' Agora: ' + num(f.leitura_agora.valor) + ' ' + f.leitura_agora.unidade + (f.leitura_agora.voltou_ao_normal === true ? ', já voltou ao normal.' : f.leitura_agora.voltou_ao_normal === false ? ', ainda fora do limite.' : '.') : ''));
  }
  const fila = r.fila_de_manutencao;
  if (fila) {
    if (!fila.totais.abertos) frases.push('Sua fila está vazia: nenhum alerta aberto nos seus prédios.');
    else {
      const p = fila.por_onde_comecar;
      frases.push('Você tem ' + fila.totais.abertos + ' alerta(s) aberto(s): ' + fila.totais.criticos + ' crítico(s) e ' + fila.totais.em_atendimento + ' em atendimento. Comece por ' + p.titulo + ' em ' + p.ativo + ' (' + p.motivo_da_ordem + ').');
    }
    if (fila.resolvidos_nas_ultimas_24h.length) frases.push('Nas últimas 24 h foram resolvidos ' + fila.resolvidos_nas_ultimas_24h.length + '.');
  }
  const esg = r.indicadores_esg?.edificios?.[0];
  if (esg) {
    const q = esg.qualidade_dos_dados;
    frases.push('Nos últimos ' + r.indicadores_esg.periodo_dias + ' dias, ' + esg.nome + ': energia de ' + energiaTxt(esg.energia_kwh_por_ocupante) + ' por ocupante e água de ' + litrosTxt(esg.agua_litros_por_ocupante_dia) + ' por ocupante por dia.'
      + ' Dados: ' + (q.leituras_validas_percentual === null ? 'sem leituras' : num(q.leituras_validas_percentual) + '% de leituras válidas') + ', ' + q.dias_com_dados + ' de ' + q.dias_no_periodo + ' dias com dados.'
      + (esg.indice_ponderado !== null ? ' Índice ponderado: ' + num(esg.indice_ponderado) + '.' : esg.fora_do_indice_porque.length ? ' Fora do índice: ' + esg.fora_do_indice_porque.join('; ').toLowerCase() + '.' : ''));
  } else if (r.resumo_indicadores) {
    const e = r.resumo_indicadores.energia_24h, w = r.resumo_indicadores.agua_24h;
    frases.push('Nas últimas 24 h: energia ' + (e ? num(e.total) + ' ' + e.unidade : 'sem leituras') + ' e água ' + (w ? num(w.total) + ' ' + w.unidade : 'sem leituras') + '.');
  }
  const fd = r.fechamento_d1;
  if (fd?.mensagem) frases.push('No fechamento de ontem (D-1, ' + fd.dia + '): sem leituras suficientes para fechar o consumo.');
  else if (fd?.total) {
    const incompleto = fd.dia_completo && (!fd.dia_completo.energia || !fd.dia_completo.agua);
    frases.push('No fechamento de ontem (D-1, ' + fd.dia + '): energia ' + (fd.total.energia_kwh === null ? 'sem dados' : energiaTxt(fd.total.energia_kwh)) + ' e água ' + (fd.total.agua_m3 === null ? 'sem dados' : litrosTxt(fd.total.agua_m3 * 1000)) + (incompleto ? ', com o dia incompleto' : '') + '.');
  }
  const pnl = r.resumo_painel;
  if (pnl) {
    frases.push('Agora há ' + pnl.alertas.abertos + ' alerta(s) aberto(s) (' + pnl.alertas.criticos + ' crítico(s), ' + pnl.alertas.pendentes + ' sem atendimento), disponibilidade de ' + num(pnl.disponibilidade_percentual) + '% e ' + (pnl.leituras_24h?.total ?? 0) + ' leituras nas últimas 24 h.');
  }
  return frases.join(' ') || 'Ainda não há dados para resumir.';
}

/* ---------- Período de referência da resposta (SP05) ---------- */

/**
 * Horário da última leitura recebida. O técnico vê só a dos prédios dele: a última comunicação dos ativos
 * do escopo (a mesma da tela de Ativos). Os outros perfis: a leitura mais recente da plataforma. Sem banco: null.
 */
async function ultimaLeituraDe(usuario) {
  try {
    if (usuario?.perfil === 'tecnico') {
      const horarios = (await montarAtivos()).ativos.filter(a => doEscopo(usuario, a.site)).map(a => a.ultimaComunicacao).filter(Boolean);
      return horarios.length ? horarios.reduce((m, x) => (Date.parse(x) > Date.parse(m) ? x : m)) : null;
    }
    return (await telemetriaRepo.ultimaLeitura?.()) ?? null;
  } catch {
    return null;
  }
}

/**
 * Período dos dados usados na resposta, nos dois formatos definidos pelo grupo (SP05):
 *   - tempo real, com o horário da última leitura: "Tempo real · última leitura 09/12 às 14:30". Os
 *     indicadores ESG são calculados das leituras até agora, então também são tempo real, com a janela:
 *     "Tempo real · últimos 30 dias · última leitura 09/12 às 14:30";
 *   - consolidado D-1, com a data: "Consolidado D-1 · 08/12/2026".
 * Uma resposta que usou os dois (ex.: ontem e agora) mostra os dois selos.
 * @returns {{ tipo: 'tempo_real'|'consolidado', rotulo: string }[]}
 */
export function periodoDe(usadas, resultados, ultimaIso) {
  const periodos = [];
  const esg = resultados.indicadores_esg;
  if (usadas.some(n => n !== 'fechamento_d1') || !usadas.length) {
    const janela = esg?.periodo_dias ? ' · últimos ' + esg.periodo_dias + ' dias' : '';
    periodos.push({ tipo: 'tempo_real', rotulo: 'Tempo real' + janela + (ultimaIso ? ' · última leitura ' + brt(ultimaIso) : ' · nenhuma leitura recebida ainda') });
  }
  const fd = resultados.fechamento_d1;
  if (fd?.dia) periodos.push({ tipo: 'consolidado', rotulo: 'Consolidado D-1 · ' + fd.dia });
  return periodos;
}

/**
 * Resposta montada só com os dados (sem chamar o Gemini): abre a conversa e substitui a IA quando a
 * cota gratuita acaba ou a IA está fora. Usa as mesmas ferramentas e filtros do perfil.
 */
export async function resumoSemIA(usuario, contexto = {}) {
  const liberadas = FERRAMENTAS_DO_PERFIL[usuario?.perfil] ?? [];
  if (!liberadas.length) throw Object.assign(new Error('Perfil sem acesso à Luna.'), { status: 403 });
  const ctx = contextoValido(contexto);
  const consultas = consultasIniciais(usuario.perfil, ctx, liberadas);
  if (usuario.perfil === 'consultor' && !consultas.some(([n]) => n === 'indicadores_esg')) consultas.push(['indicadores_esg', { dias: 30 }]);
  const resultados = {};
  const [ultima] = await Promise.all([ultimaLeituraDe(usuario), ...consultas.map(async ([nome, args]) => {
    try { resultados[nome] = await FERRAMENTAS[nome].executar(args, usuario); } catch { /* segue com o que veio */ }
  })]);
  const texto = textoSemIA(usuario.perfil, resultados);
  return { texto, fala: texto, cartoes: cartoesDe(resultados), acoes: acoesDe(resultados, usuario.perfil, ctx), fontes: [...new Set(Object.keys(resultados).map(n => FONTE[n] ?? n)), 'sem IA'], periodo: periodoDe(Object.keys(resultados), resultados, ultima), semIA: true };
}

/* ---------- Cota do Gemini gratuito, limite por pessoa e cache ---------- */
export const estadoLuna = { dia: null, chamadasHoje: 0, respostasDoCache: 0, semIAPorCota: 0 };
const chamadasRecentes = [];
const diaBrt = () => new Intl.DateTimeFormat('en-CA', { timeZone: config.fusoHorario ?? 'America/Sao_Paulo' }).format(new Date());
const erroCota = tipo => Object.assign(new Error(tipo === 'dia' ? 'limite diário da IA gratuita atingido' : 'muitas perguntas por minuto para a IA gratuita'), { status: 429, cota: tipo });
/** Reserva uma requisição ao Gemini dentro da cota configurada (GEMINI_LIMITE_DIA / GEMINI_LIMITE_MINUTO). */
function reservarChamada() {
  const hoje = diaBrt();
  if (estadoLuna.dia !== hoje) { estadoLuna.dia = hoje; estadoLuna.chamadasHoje = 0; }
  const agora = Date.now();
  while (chamadasRecentes.length && agora - chamadasRecentes[0] > 60000) chamadasRecentes.shift();
  if (estadoLuna.chamadasHoje >= (config.gemini.limiteDia ?? 200)) throw erroCota('dia');
  if (chamadasRecentes.length >= (config.gemini.limiteMinuto ?? 10)) throw erroCota('minuto');
  estadoLuna.chamadasHoje++;
  chamadasRecentes.push(agora);
}
/** Pessoa que pergunta demais em sequência não esgota a cota de todos. */
const POR_PESSOA_MINUTO = 6;
const perguntasPorPessoa = new Map();
function pessoaNoLimite(usuario) {
  const id = usuario?.id ?? usuario?.nome ?? '-';
  const agora = Date.now();
  const lista = (perguntasPorPessoa.get(id) ?? []).filter(x => agora - x < 60000);
  if (lista.length >= POR_PESSOA_MINUTO) { perguntasPorPessoa.set(id, lista); return true; }
  lista.push(agora);
  perguntasPorPessoa.set(id, lista);
  return false;
}
/** A mesma pergunta, na mesma tela e com a mesma conversa recente, em até 60 s: reaproveita a resposta. */
const CACHE_RESPOSTA_MS = 60000;
const cacheRespostas = new Map();
// A chave usa o mesmo histórico que vai para o Gemini (quem enviou e o texto de cada mensagem), resumido
// num hash: a mesma pergunta em outra conversa não reaproveita a resposta.
const chaveResposta = (u, ctx, prefs, pergunta, historico) => createHash('sha256').update(JSON.stringify([
  u?.perfil, u?.id ?? u?.nome, (u?.predios ?? []).join(','), ctx, prefs,
  pergunta.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim(),
  historico.map(m => [m.role === 'u' ? 'user' : 'model', m.text]),
])).digest('hex');
function guardarResposta(chave, resposta) {
  cacheRespostas.set(chave, { em: Date.now(), resposta });
  if (cacheRespostas.size > 200) cacheRespostas.delete(cacheRespostas.keys().next().value);
}

// Se o modelo configurado estiver sobrecarregado ou fora do ar, a Luna tenta estes, nesta ordem
// (os "lite" costumam responder mesmo quando os maiores estão lotados).
const MODELOS_RESERVA = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const PAUSA_MODELO_MS = 120000;     // modelo que falhou fica de fora por 2 min
const indisponivelAte = new Map();
const espera = ms => new Promise(r => setTimeout(r, ms));
// Sobrecarga (429/503), erro interno (500) e falha de rede valem nova tentativa; chave ou pedido inválidos, não.
const temporario = err => err.name === 'TimeoutError' || err.name === 'TypeError' || [429, 500, 503].includes(err.statusGemini);

async function chamarModelo(modelo, contents, pedido) {
  reservarChamada();   // dentro da cota gratuita configurada; fora dela, a Luna responde sem IA
  const r = await fetch(URL_API + encodeURIComponent(modelo) + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.chave },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: pedido.sistema }] },
      contents,
      tools: [{ functionDeclarations: pedido.declaracoes }],
      generationConfig: { temperature: 0.2, maxOutputTokens: pedido.maxTokens ?? 400 },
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
export async function perguntarLuna(pergunta, historico = [], usuario, contexto = {}, ajustes = {}) {
  const contents = historico.map(m => ({ role: m.role === 'u' ? 'user' : 'model', parts: [{ text: m.text }] }));
  const liberadas = FERRAMENTAS_DO_PERFIL[usuario?.perfil] ?? [];
  if (!liberadas.length) throw Object.assign(new Error('Perfil sem acesso à Luna.'), { status: 403 });
  const ctx = contextoValido(contexto), prefs = preferenciasValidas(ajustes);
  // Sem chave do Gemini: responde com os dados de agora, sem IA (todos os perfis, não só o gestor).
  if (!lunaConfigurada()) {
    const r = await resumoSemIA(usuario, ctx);
    return { ...r, texto: 'A IA não está configurada; respondi com os dados de agora: ' + r.texto, fala: r.texto };
  }
  if (pessoaNoLimite(usuario)) {
    const r = await resumoSemIA(usuario, ctx);
    return { ...r, texto: 'Você fez muitas perguntas seguidas; para poupar a IA gratuita, aqui vai o resumo de agora: ' + r.texto, fala: r.texto };
  }
  const chave = chaveResposta(usuario, ctx, prefs, pergunta, historico);
  const guardada = cacheRespostas.get(chave);
  if (guardada && Date.now() - guardada.em < CACHE_RESPOSTA_MS) { estadoLuna.respostasDoCache++; return guardada.resposta; }
  try {
    const resposta = await responderComIA(pergunta, contents, usuario, liberadas, ctx, prefs);
    guardarResposta(chave, resposta);
    return resposta;
  } catch (err) {
    // Cota gratuita esgotada ou Gemini fora do ar/sobrecarregado: responde sem IA, com os dados de agora.
    if (!err.cota && ![502, 503].includes(err.status)) throw err;
    if (err.cota) estadoLuna.semIAPorCota++;
    // Pedido recusado pelo Google (ex.: declaração de ferramenta inválida) não é sobrecarga: fica no log.
    else console.error('[luna] ' + (usuario?.perfil ?? '') + ': ' + err.message.slice(0, 300) + (err.statusGemini === 400 ? ' (pedido recusado pelo Gemini: confira as declarações das ferramentas)' : ''));
    const r = await resumoSemIA(usuario, ctx);
    const motivo = err.cota ? 'A IA gratuita atingiu o limite ' + (err.cota === 'dia' ? 'de hoje' : 'deste minuto') : 'A IA não respondeu agora';
    return { ...r, texto: motivo + '; respondi sem IA, com os dados de agora: ' + r.texto, fala: r.texto };
  }
}

/** Uma resposta com o Gemini: dados da tela adiantados, rodadas de ferramentas e cartões e ações. */
async function responderComIA(pergunta, contents, usuario, liberadas, ctx, prefs) {
  const pedido = { sistema: sistemaDo(usuario, prefs, ctx), declaracoes: declaracoes(liberadas, usuario.perfil), maxTokens: prefs.estilo === 'detalhada' ? 700 : 400 };
  // Os dados da tela e do perfil já vão junto com a pergunta: a maioria das respostas sai na primeira
  // chamada, sem a rodada extra de ferramenta (a fala começa mais cedo). As outras continuam disponíveis.
  const iniciais = consultasIniciais(usuario.perfil, ctx, liberadas);
  const resultados = {};
  const [ultima] = await Promise.all([ultimaLeituraDe(usuario), ...iniciais.map(async ([nome, args]) => {
    try { resultados[nome] = await FERRAMENTAS[nome].executar(args, usuario); } catch { /* o modelo usa as ferramentas */ }
  })]);
  const blocos = Object.entries(resultados).map(([nome, r]) => 'Dados atuais, já consultados agora com ' + nome + (nome === 'ficha_alerta' ? ' (é o alerta aberto na tela)' : '') + ' (use-os sem chamar essa ferramenta de novo):\n' + JSON.stringify(r));
  // O horário da última leitura vai junto: é com ele que a resposta indica o "tempo real".
  blocos.push('Última leitura recebida pela plataforma: ' + (ultima ? brt(ultima) : 'nenhuma ainda') + '.');
  contents.push({ role: 'user', parts: [{ text: blocos.join('\n\n') + '\n\nPergunta: ' + pergunta }] });

  const usadas = Object.keys(resultados);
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
        : cartoesDe(resultados);
      return { texto, fala: texto, fontes: [...new Set(usadas.map(n => FONTE[n] ?? n))], cartoes, acoes: acoesDe(resultados, usuario.perfil, ctx), periodo: periodoDe([...new Set(usadas)], resultados, ultima), modelo: modeloUsado };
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
      else if (!resultado?.erro && liberadas.includes(name)) resultados[name] = resultado;
      return { functionResponse: { name, response: { resultado } } };
    }));
    contents.push({ role: 'user', parts: respostas });
  }
  throw Object.assign(new Error('A Luna não chegou a uma resposta em ' + MAX_PASSOS + ' consultas.'), { status: 502 });
}
