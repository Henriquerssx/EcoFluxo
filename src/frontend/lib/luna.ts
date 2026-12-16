// Luna · agente de dados. Modo local: regras sobre os dados da API.
// Modo api: POST no seu backend de IA, com a chave guardada no servidor.
// Nesta etapa ela responde sobre as leituras gravadas no banco, o consumo e a comunicação dos
// dispositivos. Não há limiares nem alertas.
import type { Consumo, Leitura, VisaoGeral } from './tipos';
import { fAuto, fDec, fInt, haQuanto, normalizar } from './formato';
import { MEDICOES, nomeMedicao, valorLeitura } from './medicoes';
import type { Perfil } from './acesso';
import { sessaoCaiu } from './sessao';
import { ErroApi, requisitar } from './http';
import { idiomaSalvo } from './idioma';
import { preferencias } from './preferencias';
import { quando } from './comunicacao';

export type TomLuna = 'normal' | 'atencao' | 'desconectado';

export type CartaoLuna =
  | { type: 'kpis'; items: [string, string | number, string][] }
  | { type: 'list'; items: { level: TomLuna; icon?: string; title: string; sub: string }[] }
  | { type: 'spark'; title: string; values: number[]; peak: number };

/** Ação sugerida pela Luna: navega pela plataforma (não gasta chamada à IA). */
export type AcaoLuna = { tipo: 'abrir_alerta'; alertaId: string; rotulo: string } | { tipo: 'ir'; tela: string; rotulo: string };

/**
 * Período de referência dos dados da resposta (SP05): tempo real com a última leitura, uma janela de
 * dias ou o consolidado D-1 com a data. Vem do backend; no modo local, sai da última leitura da tela.
 */
export interface PeriodoLuna { tipo: 'tempo_real' | 'consolidado'; rotulo: string }

export interface RespostaLuna { text: string; speak: string; cards: CartaoLuna[]; src: string[]; acoes?: AcaoLuna[]; periodo?: PeriodoLuna[] }

export interface MensagemLuna {
  role: 'u' | 'm';
  text?: string;
  thinking?: boolean;
  shown?: string | null;
  streaming?: boolean;
  cards?: CartaoLuna[];
  src?: string[];
  acoes?: AcaoLuna[];
  periodo?: PeriodoLuna[];
}

/** Energia com a unidade legível: Wh abaixo de 1 kWh (bancada), kWh acima. */
export const energiaTexto = (kwh: number) => (kwh < 1 ? fAuto(kwh * 1000) + ' Wh' : fAuto(kwh) + ' kWh');

export function statusConsumo(c: Consumo | null, oque: string): ['ok' | 'warn', 'info' | 'check' | 'tri', string] {
  if (!c) return ['warn', 'info', 'Sem leituras de ' + oque + ' nas últimas 24 h'];
  if (c.variacao === null) return ['ok', 'info', 'Sem base nas 24 h anteriores'];
  return c.variacao <= 0
    ? ['ok', 'check', fDec(-c.variacao, 1) + '% abaixo das 24 h anteriores']
    : ['warn', 'tri', fDec(c.variacao, 1) + '% acima das 24 h anteriores'];
}

// Palavras da pergunta que apontam para cada medição do firmware.
const PALAVRAS: Record<string, RegExp> = {
  temperatura_ambiente: /temperat|calor|graus/,
  umidade_relativa: /umidade/,
  corrente_rms: /corrente|amper/,
  tensao_rms: /tensao|volt/,
  potencia_ativa: /potencia|watt/,
  energia_acumulada: /energia acumulada/,
  vazao_instantanea: /vazao|fluxo de agua/,
  volume_periodo: /volume/,
  volume_acumulado: /volume/,
  sinal_vazamento: /vazamento|vaza/,
  vazamento_detectado: /vazamento|vaza/,
  passagens: /passag|presenca|pessoa|ocupa/,
};

const tom = (l: Leitura): TomLuna => (l.status === 'STATUS_SENSOR_FAULT' ? 'atencao' : 'normal');
const itemLeitura = (l: Leitura) => ({ level: tom(l), title: nomeMedicao(l.medicao) + ': ' + valorLeitura(l), sub: l.dispositivo + ' · ' + l.sensor + ' · ' + haQuanto(l.em) });

export function localMind(q: string, d: VisaoGeral | null, edificio: string): RespostaLuna {
  const n = normalizar(q);
  if (!d) return { text: 'Ainda não recebi os dados da plataforma. Tente de novo em instantes.', speak: 'Ainda não recebi os dados da plataforma.', cards: [], src: [] };
  const semLeitura = { text: 'Ainda não há leituras. Elas aparecem quando a bancada enviar as primeiras medições.', speak: 'Ainda não há leituras.', cards: [], src: ['leituras'] };

  // Dispositivo pelo código (ex.: esp32-bancada-01).
  const disp = d.dispositivos.find((x) => n.includes(normalizar(x.codigo)));
  if (disp) {
    const meds = d.medicoes.filter((l) => l.dispositivo === disp.codigo);
    return {
      text: disp.codigo + (disp.ativo ? ' (' + disp.ativo + ')' : '') + ' está ' + (disp.estado === 'conectado' ? 'conectado' : 'sem comunicação') + ', com último contato ' + haQuanto(disp.ultimoContato) + '. ' + (meds.length ? 'Tenho ' + meds.length + ' medições recentes dele.' : 'Ainda não há leituras dele.'),
      speak: disp.codigo + ' está ' + (disp.estado === 'conectado' ? 'conectado.' : 'sem comunicação.'),
      cards: meds.length ? [{ type: 'list', items: meds.slice(0, 6).map(itemLeitura) }] : [], src: ['dispositivos', 'leituras'],
    };
  }

  // Medição específica (temperatura, umidade, corrente...).
  const tipos = Object.keys(MEDICOES).filter((m) => PALAVRAS[m]?.test(n));
  if (tipos.length && !/consumo|24 ?h|kwh|m3/.test(n)) {
    const achadas = d.medicoes.filter((l) => tipos.includes(l.medicao));
    if (!achadas.length) return { text: 'Não há leitura de ' + nomeMedicao(tipos[0]).toLowerCase() + ' ainda.', speak: 'Não há essa leitura ainda.', cards: [], src: ['leituras'] };
    const l = achadas[0];
    return {
      text: 'A última leitura de ' + nomeMedicao(l.medicao).toLowerCase() + ' é ' + valorLeitura(l) + ', do ' + l.sensor + ' no ' + l.dispositivo + ', recebida ' + haQuanto(l.em) + '.' + (l.status === 'STATUS_SENSOR_FAULT' ? ' Essa leitura veio com falha do sensor.' : ''),
      speak: nomeMedicao(l.medicao) + ': ' + valorLeitura(l) + '.',
      cards: [{ type: 'list', items: achadas.map(itemLeitura) }], src: ['leituras'],
    };
  }

  if (/desconect|sem comunic|offline|wi-?fi|conectad|dispositiv|esp32/.test(n)) {
    const off = d.dispositivos.filter((x) => x.estado === 'desconectado');
    if (!d.dispositivos.length) return { text: 'Não há dispositivos ativos na tabela devices.', speak: 'Não há dispositivos cadastrados.', cards: [], src: ['dispositivos'] };
    return {
      text: d.totais.conectados + ' de ' + d.totais.dispositivos + ' dispositivo(s) estão se comunicando. ' + (off.length ? 'Sem comunicação: ' + off.map((x) => x.codigo + ' (' + haQuanto(x.ultimoContato) + ')').join('; ') + '. Verifique a alimentação e o Wi-Fi da bancada.' : 'Nenhum está sem comunicação.'),
      speak: d.totais.conectados + ' de ' + d.totais.dispositivos + ' dispositivos conectados.',
      cards: [{ type: 'list', items: d.dispositivos.map((x) => ({ level: x.estado === 'conectado' ? 'normal' : 'desconectado', icon: 'cpu', title: x.codigo, sub: x.estado === 'conectado' ? 'conectado · ' + haQuanto(x.ultimoContato) : 'sem comunicação · ' + haQuanto(x.ultimoContato) })) }],
      src: ['dispositivos'],
    };
  }

  if (/alerta|critic|ocorrenc|reconhec|atencao|ativo/.test(n)) {
    const al = d.alertas;
    const fora = d.ativosAtencao;
    if (!al.abertos)
      return {
        text: 'Não há alertas abertos. ' + (fora.length ? fora.length + ' ativo(s) fora do normal: ' + fora.map((a) => a.nome + ' (' + (a.estado === 'desconectado' ? 'sem comunicação' : a.estado) + ')').join('; ') + '.' : 'Todos os ativos estão normais.'),
        speak: 'Não há alertas abertos.', cards: fora.length ? [{ type: 'list', items: fora.slice(0, 5).map((a) => ({ level: a.estado === 'desconectado' ? 'desconectado' : 'atencao', title: a.nome, sub: a.codigo + ' · ' + haQuanto(a.ultimaComunicacao) })) }] : [], src: ['alertas', 'ativos'],
      };
    return {
      text: 'Há ' + al.abertos + ' alerta(s) aberto(s): ' + al.criticos + ' crítico(s) e ' + al.pendentes + ' pendente(s). O mais recente: ' + al.lista[0].titulo + '.',
      speak: al.abertos + ' alertas abertos.',
      cards: [{ type: 'list', items: al.lista.slice(0, 4).map((a) => ({ level: 'atencao', icon: a.nivel === 'critico' ? 'oct' : 'tri', title: a.titulo, sub: a.site + ' · há ' + a.haMin + ' min' })) }], src: ['alertas'],
    };
  }

  if (/falha|defeito|erro|fault|invalid/.test(n)) {
    const l24 = d.leituras24h;
    if (!l24.total) return semLeitura;
    const falhas = d.medicoes.filter((l) => l.status === 'STATUS_SENSOR_FAULT');
    return {
      text: 'Nas últimas 24 h chegaram ' + fInt(l24.total) + ' leituras: ' + fInt(l24.validas) + ' válidas e ' + fInt(l24.falhas) + ' com falha do sensor.' + (falhas.length ? ' Na leitura mais recente, estão com falha: ' + falhas.map((l) => nomeMedicao(l.medicao)).join(', ') + '.' : ''),
      speak: fInt(l24.falhas) + ' leituras com falha de sensor nas últimas 24 horas.',
      cards: [{ type: 'kpis', items: [['Leituras', fInt(l24.total), '24 h'], ['Válidas', fInt(l24.validas), ''], ['Com falha', fInt(l24.falhas), '']] }], src: ['leituras'],
    };
  }

  if (/agua|hidro|m3/.test(n)) {
    const w = d.agua;
    return w
      ? { text: 'Nas últimas 24 h, ' + edificio + ' consumiu ' + fAuto(w.total) + ' m³ de água. ' + statusConsumo(w, 'água')[2] + '.', speak: 'Foram ' + fAuto(w.total) + ' metros cúbicos de água nas últimas 24 horas.', cards: [{ type: 'spark', title: 'm³ por hora · 24 h', values: w.porHora.map((x) => x.valor), peak: w.porHora.findIndex((x) => x.valor === w.pico.valor) }], src: ['consumo de água', 'últimas 24 h'] }
      : { text: 'Não há leituras de volume de água nas últimas 24 h.', speak: 'Não há leituras de água.', cards: [], src: [] };
  }
  if (/energia|consumo|kwh|pico|carga/.test(n)) {
    const e = d.energia;
    return e
      ? {
          text: 'Nas últimas 24 h, ' + edificio + ' consumiu ' + energiaTexto(e.total) + ', ' + statusConsumo(e, 'energia')[2] + '. O pico foi às ' + e.pico.rotulo + ', com ' + energiaTexto(e.pico.valor) + '.',
          speak: 'Foram ' + fAuto(e.total) + ' quilowatts-hora nas últimas 24 horas. O pico foi às ' + e.pico.rotulo + '.',
          cards: [{ type: 'spark', title: 'kWh por hora · 24 h', values: e.porHora.map((x) => x.valor), peak: e.porHora.findIndex((x) => x.valor === e.pico.valor) }, { type: 'kpis', items: [['Total', fAuto(e.total), 'kWh'], ['24 h anteriores', fAuto(e.anterior), 'kWh']] }],
          src: ['consumo de energia', 'últimas 24 h'],
        }
      : { text: 'Não há leituras de energia nas últimas 24 h.', speak: 'Não há leituras de energia.', cards: [], src: [] };
  }

  if (/leitura|chegou|recebid|mqtt|broker|ultima|sensor|dado/.test(n)) {
    if (!d.ultimasLeituras.length) return semLeitura;
    const l = d.ultimasLeituras[0];
    return {
      text: 'A leitura mais recente chegou ' + haQuanto(l.em) + ': ' + nomeMedicao(l.medicao).toLowerCase() + ' de ' + valorLeitura(l) + ', do ' + l.dispositivo + '. Nas últimas 24 h foram ' + fInt(d.leituras24h.total) + ' leituras gravadas.',
      speak: 'A última leitura chegou ' + haQuanto(l.em) + '.',
      cards: [{ type: 'list', items: d.ultimasLeituras.slice(0, 5).map(itemLeitura) }], src: ['leituras'],
    };
  }

  if (/resum|hoje|visao|geral|como esta|status|panorama|situacao/.test(n)) {
    const e = d.energia, w = d.agua;
    if (!d.leituras24h.total && !d.dispositivos.length) return semLeitura;
    return {
      text: edificio + ': ' + d.totais.conectados + ' de ' + d.totais.dispositivos + ' dispositivo(s) conectados e ' + fInt(d.leituras24h.total) + ' leituras gravadas nas últimas 24 h. ' + (e ? 'Energia: ' + fAuto(e.total) + ' kWh. ' : '') + (w ? 'Água: ' + fAuto(w.total) + ' m³.' : ''),
      speak: fInt(d.leituras24h.total) + ' leituras nas últimas 24 horas.',
      cards: [{ type: 'kpis', items: ([['Leituras', fInt(d.leituras24h.total), '24 h'], ['Conectados', d.totais.conectados + ' de ' + d.totais.dispositivos, '']] as [string, string | number, string][]).concat(e ? [['Energia 24 h', fAuto(e.total), 'kWh']] : []).concat(w ? [['Água 24 h', fAuto(w.total), 'm³']] : []) }],
      src: ['leituras', 'dispositivos'],
    };
  }
  if (/^(oi|ola|hi|hey|bom dia|boa tarde|boa noite|e ai)\b|luna|o que voce|ajuda|pode fazer/.test(n))
    return { text: 'Oi! Eu sou a Luna, a agente de dados do EcoFluxo. Acompanho as leituras que os sensores da bancada enviam para a plataforma. Pergunte por uma medição, pela energia ou pela água, pelos dispositivos ou peça um resumo.', speak: 'Oi! Eu sou a Luna. Como posso ajudar?', cards: [], src: [] };
  return { text: 'Ainda não tenho esse dado. Posso responder sobre as medições recebidas, energia e água e a comunicação dos dispositivos.', speak: 'Não tenho esse dado.', cards: [], src: [] };
}

export interface ConfigLuna { ia: boolean }
/** Tela aberta e alerta em foco: a Luna usa para entender "este alerta" e adiantar os dados certos. */
export interface ContextoLuna { tela: string | null; alertaId: string | null }

const SEM_CONEXAO: RespostaLuna = {
  text: 'Estou sem conexão com a plataforma agora. Assim que a internet voltar, consulto os dados de novo.',
  speak: 'Estou sem conexão com a plataforma agora.', cards: [], src: [],
};
/** Ajustes da pessoa que vão para a IA (o servidor valida cada um). */
const ajustesLuna = () => {
  const p = preferencias();
  return { estilo: p.estiloResposta, recomendacoes: p.recomendacoes, idioma: idiomaSalvo(), tratamento: p.tratamento };
};

/** Modo local (regras sobre os dados da tela): o período é o tempo real da última leitura exibida. */
function periodoLocal(d: VisaoGeral | null): PeriodoLuna[] {
  const ultima = (d?.medicoes ?? []).reduce<string | null>((m, l) => (l.em && (!m || l.em > m) ? l.em : m), null);
  return [{ tipo: 'tempo_real', rotulo: ultima ? 'Tempo real · última leitura ' + quando(ultima) : 'Tempo real · nenhuma leitura recebida ainda' }];
}
const mente = (q: string, d: VisaoGeral, edificio: string): RespostaLuna => ({ ...localMind(q, d, edificio), periodo: periodoLocal(d) });

/**
 * Pergunta à Luna. Com a IA ligada, o backend chama o Google Gemini, que consulta os dados da
 * plataforma (painel, ativos, alertas, histórico e fluxo) antes de responder. Se a IA não responder,
 * a Luna usa as regras locais sobre os dados do painel e avisa.
 */
export async function perguntar(q: string, cfg: ConfigLuna, d: VisaoGeral | null, edificio: string, historico: MensagemLuna[], contexto: ContextoLuna = { tela: null, alertaId: null }): Promise<RespostaLuna> {
  // Sem internet: avisa na hora, em vez de esperar o tempo limite (a tela não trava).
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return d ? { ...mente(q, d, edificio), text: SEM_CONEXAO.text + ' Pelo que já estava na tela: ' + localMind(q, d, edificio).text } : SEM_CONEXAO;
  if (cfg.ia) {
    try {
      const hist = historico.filter((m) => m.text).slice(-8).map((m) => ({ role: m.role, text: m.text }));
      // requisitar (lib/http.ts) e não pedirJson: aqui a falha não vira só uma mensagem, a Luna responde
      // com as regras locais e cita o motivo ("HTTP 500" ou o erro do backend).
      const r = await requisitar('/api/luna', { metodo: 'POST', corpo: { pergunta: q, historico: hist, contexto, ajustes: ajustesLuna() }, aoNaoAutorizar: sessaoCaiu });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'HTTP ' + r.status);
      return { text: j.texto, speak: j.fala || j.texto, cards: j.cartoes || [], acoes: j.acoes || [], periodo: Array.isArray(j.periodo) ? j.periodo : [], src: [...(j.fontes || []), ...(j.semIA ? [] : ['Luna (IA)'])] };
    } catch (err) {
      // Sessão expirada (401): volta para o login, sem cair nas regras locais.
      if (err instanceof ErroApi && err.codigo === 'sessao') return { text: 'Sua sessão terminou. Entre de novo para continuar.', speak: 'Sua sessão terminou.', cards: [], src: [] };
      // Falha de rede: a plataforma está fora do alcance; só o gestor tem os dados do painel na tela.
      if (err instanceof ErroApi && err.codigo === 'rede') return d ? { ...mente(q, d, edificio), text: SEM_CONEXAO.text + ' Pelo que já estava na tela: ' + localMind(q, d, edificio).text } : SEM_CONEXAO;
      if (!d) return { text: 'A IA não respondeu agora (' + (err as Error).message + '). Tente de novo em instantes.', speak: 'A IA não respondeu agora.', cards: [], src: [] };
      const loc = mente(q, d, edificio);
      loc.text = 'A IA não respondeu agora (' + (err as Error).message + '). Respondi com as regras locais: ' + loc.text;
      return loc;
    }
  }
  await new Promise((r) => setTimeout(r, 450 + Math.random() * 350));
  return d ? mente(q, d, edificio) : localMind(q, d, edificio);
}

export const SUGG = ['Resuma os dados de hoje', 'Qual a última temperatura?', 'Os dispositivos estão conectados?', 'Como foi a energia nas últimas 24 h?'];
// Sugestões da tela inicial da Luna (SP05, RF11): de 3 a 5 por perfil e pela tela aberta, cobrindo o
// tempo real e, para quem vê consumo (gestão e consultoria ESG), o consolidado D-1. O técnico não vê
// indicadores de consumo (RF01), então as dele são da fila de manutenção.
export const LUNA_SUG = [
  ['grid', 'Resuma os dados de hoje'],
  ['tri', 'Há alertas críticos agora?'],
  ['cpu', 'Os dispositivos estão conectados?'],
  ['bolt', 'Como foi a energia nas últimas 24 h?'],
  ['doc', 'Como fechou o consumo de ontem (D-1)?'],
] as const;

type Sugestao = readonly [string, string];
/** Sugestões da Luna de acordo com a visão de cada perfil (RF01) e a tela aberta. */
export function sugestoesDo(p: Perfil | undefined, ctx: ContextoLuna = { tela: null, alertaId: null }): readonly Sugestao[] {
  if (p === 'consultor') {
    if (ctx.tela === 'comparar' || ctx.tela === 'exportar')
      return [['leaf', 'Como está a saúde dos dados do prédio?'], ['check', 'O prédio entra no índice LEED? Por quê?'], ['bolt', 'Qual a energia por ocupante nos últimos 30 dias?'], ['wave', 'Qual foi o dia de maior consumo?']];
    return [['bolt', 'Como foi a energia nas últimas 24 h?'], ['drop', 'E o consumo de água?'], ['doc', 'Como fechou o consumo de ontem (D-1)?'], ['wave', 'Qual foi o pico de consumo de energia?'], ['leaf', 'Como está a saúde dos dados do prédio?']];
  }
  if (p === 'tecnico') {
    if (ctx.alertaId)
      return [['tri', 'Explique este alerta'], ['wrench', 'O que devo verificar primeiro?'], ['check', 'Ele já voltou ao normal?'], ['clock', 'Já aconteceu antes neste ativo?']];
    return [['wrench', 'Por onde eu começo?'], ['tri', 'Quais são os mais críticos?'], ['clock', 'O que aconteceu nas últimas 24 h?'], ['off', 'Algum ativo está sem comunicação?']];
  }
  if (ctx.alertaId) return [['tri', 'Resuma este alerta'], ['wrench', 'Quem está atendendo?'], ['check', 'Ele já voltou ao normal?'], ['clock', 'Já aconteceu antes neste ativo?']];
  if (ctx.tela === 'fechamento') return [['doc', 'Como fechou o consumo de ontem (D-1)?'], ['check', 'O fechamento de ontem está completo?'], ['leaf', 'Quanto de emissões ontem?'], ['bolt', 'E como está a energia agora?']];
  if (ctx.tela === 'alertas') return [['tri', 'Resuma os alertas abertos'], ['wrench', 'Qual é o mais crítico agora?'], ['clock', 'Algum alerta escalonou por falta de atendimento?'], ['grid', 'Resuma os dados de hoje']];
  return LUNA_SUG;
}

/** "Oi, Luna, ..." chama a Luna: o chamado sai da pergunta e o resto é respondido. */
export const semChamado = (s: string) => s.replace(/^\s*(oi|olá|ola|hi|hai|rai|hey|ei|e aí)?[\s,!.]*luna[\s,!.?:]*/i, '').trim();
