// Visão geral do portfólio: monta, a partir do banco, o que o painel central mostra.
// Tudo é lido do Supabase, alimentado pelo fluxo ESP32 -> EMQX -> backend: consumo de energia e água,
// alertas (tabela alerts), mapa de ocorrências, reconhecimento, ativos, leituras e dispositivos.
// Os alertas vêm do motor de alertas (motorAlertasService.js); avisos informativos ficam fora dos
// contadores. Sem leitura no banco, os campos vêm vazios.
// Energia e água vêm dos acumulados publicados pelo ESP32 (energia_acumulada em Wh e
// volume_acumulado em L): o consumo de cada hora é a diferença do acumulado entre as fronteiras.
import { config } from '../config/index.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import { ESTADOS, dispositivoDoAtivo, estadoDeComunicacao, estadoDoAtivo, heartbeatDe, siteDoAtivo } from '../models/ativo.js';
import { STATUS_ALERTA, nivelDoAlerta, TIPOS_AVISO } from '../models/alerta.js';
import { grupoDoAtivo } from '../models/consolidacao.js';
import { maximosDoAcumulado } from '../models/sensoresAgua.js';
import { paraKwh, paraM3, consumoPorIntervalo, completarInicio, somarSeries, variacaoPercentual, rotuloHora, fronteirasHorarias, diaLocal, disponibilidade } from './calculos.js';

const DIAS_MAPA = 14;
const MAX_ATIVOS_ATENCAO = 20;
const CACHE_MS = 10000;          // vários painéis abertos não multiplicam as consultas
const LEITURAS_RECENTES = 500;   // janela para achar a última leitura de cada medição
const ULTIMAS_EXIBIDAS = 8;
const ACUMULADOS = {
  energia: { tipo: 'energia_acumulada', converter: paraKwh },
  agua: { tipo: 'volume_acumulado', converter: paraM3 },
};
const cache = new Map();

/**
 * Consumo por hora das últimas 24 h e das 24 h anteriores, somando os dispositivos.
 * São 49 fronteiras horárias (agora - 48 h até agora); cada intervalo é uma hora.
 */
async function consumo48h(dispositivos, { tipo, converter }, agora) {
  const fronteiras = fronteirasHorarias(agora, 48);
  const inicio24 = fronteiras[24];
  let temDados = false;
  const series = await Promise.all(dispositivos.map(async d => {
    const lidos = await Promise.all(fronteiras.map(p => telemetriaRepo.ultimoValorAte(d.id, tipo, p.toISOString())));
    const ultimo = lidos[lidos.length - 1];
    // O acumulado só conta se houver leitura nas últimas 24 h (senão é um valor antigo parado).
    if (ultimo && new Date(ultimo.recorded_at) > inicio24) temDados = true;
    let valores = lidos.map(l => (l ? converter(Number(l.valor), l.unidade) : null));
    // Aparelho que começou a medir no meio de uma hora: o consumo conta desde a primeira leitura.
    const j = valores.findIndex(v => v !== null);
    if (j > 0) {
      const p = await telemetriaRepo.primeiroValorDesde(d.id, tipo, fronteiras[j - 1].toISOString());
      const primeira = p ? { valor: converter(Number(p.valor), p.unidade), em: new Date(p.recorded_at) } : null;
      if (primeira && primeira.valor !== null) valores = completarInicio(valores, fronteiras, primeira);
    }
    // Água (#218): sem somar a troca de sensor nem salto maior que o sensor mede entre as duas leituras.
    const maximos = tipo === 'volume_acumulado' ? maximosDoAcumulado(lidos, fronteiras) : null;
    return consumoPorIntervalo(valores, lidos.map(l => l?.sensor_id ?? null), maximos);
  }));
  if (!temDados) return null;
  const tudo = somarSeries(series, 48);
  const anteriorHora = tudo.slice(0, 24), porHora = tudo.slice(24);
  const total = porHora.reduce((a, b) => a + b, 0), anterior = anteriorHora.reduce((a, b) => a + b, 0);
  let pico = 0;
  porHora.forEach((v, i) => { if (v > porHora[pico]) pico = i; });
  const rotulos = fronteiras.slice(24, 48).map(h => rotuloHora(h, config.fusoHorario));
  return {
    total, anterior, variacao: variacaoPercentual(total, anterior),
    porHora: porHora.map((v, i) => ({ rotulo: rotulos[i], valor: v, anterior: anteriorHora[i] })),
    pico: { rotulo: rotulos[pico], valor: porHora[pico] },
  };
}

export async function montarVisaoGeral(site = 'all') {
  const salvo = cache.get(site);
  if (salvo && Date.now() - salvo.em < CACHE_MS) return salvo.dados;

  const agora = new Date(), agoraMs = agora.getTime();
  const [ativos, dispositivos, abertos, ocorrencias] = await Promise.all([
    ativosRepo.listarComLocal(), dispositivosRepo.listarAtivos(),
    alertasRepo.listarAbertos(), alertasRepo.listarDesde(new Date(agoraMs - DIAS_MAPA * 86400000).toISOString()),
  ]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  const siteDe = d => siteDoAtivo(ativoPorId.get(d.asset_id));
  const sites = [...new Set([...ativos.map(siteDoAtivo), ...dispositivos.map(siteDe)])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const dispEsc = dispositivos.filter(d => site === 'all' || siteDe(d) === site);
  const ativosEsc = ativos.filter(a => site === 'all' || siteDoAtivo(a) === site);
  const porId = new Map(dispEsc.map(d => [d.id, d]));
  const ids = dispEsc.map(d => d.id);

  const desde24 = new Date(agoraMs - 86400000).toISOString();
  const [energia, agua, recentes, contagem, diagEnergia, diagAgua] = await Promise.all([
    consumo48h(dispEsc, ACUMULADOS.energia, agora),
    consumo48h(dispEsc, ACUMULADOS.agua, agora),
    telemetriaRepo.ultimasLeituras(ids, LEITURAS_RECENTES),
    telemetriaRepo.contarDesde(ids, desde24),
    telemetriaRepo.diagnosticoMedicao(ids, ACUMULADOS.energia.tipo, desde24),
    telemetriaRepo.diagnosticoMedicao(ids, ACUMULADOS.agua.tipo, desde24),
  ]);

  // RF07: Desconectado após 3 ciclos nominais do dispositivo sem leitura.
  const listaDisp = dispEsc
    .map(d => {
      const at = ativoPorId.get(d.asset_id);
      return {
        id: d.id, codigo: d.device_code, ativo: at?.name ?? null, codigoAtivo: at?.asset_code ?? null, tipoAtivo: at?.asset_type ?? null,
        site: siteDe(d), local: at?.locations?.name ?? '', cicloS: d.sampling_interval_s ?? null, ultimoContato: d.last_ping ?? null,
        estado: estadoDeComunicacao(d.last_ping, agoraMs, heartbeatDe(d, config.ciclosHeartbeat, config.heartbeatPadraoS)),
      };
    })
    .sort((a, b) => (a.estado === b.estado ? a.codigo.localeCompare(b.codigo) : a.estado === 'desconectado' ? -1 : 1));

  const leitura = l => {
    const d = porId.get(l.device_id);
    return {
      id: l.id, dispositivo: d?.device_code ?? '', site: d ? siteDe(d) : '', sensor: l.sensor_id, medicao: l.tipo_medicao,
      valor: Number(l.valor), unidade: l.unidade, status: l.status, em: l.recorded_at,
    };
  };
  // Última leitura de cada medição de cada dispositivo (as leituras já vêm da mais nova para a mais antiga).
  const vistas = new Set(), medicoes = [];
  for (const l of recentes) {
    const k = l.device_id + '|' + l.tipo_medicao;
    if (vistas.has(k)) continue;
    vistas.add(k);
    medicoes.push(leitura(l));
  }
  medicoes.sort((a, b) => a.dispositivo.localeCompare(b.dispositivo) || a.medicao.localeCompare(b.medicao));

  // Estado de cada ativo (RF07): heartbeat com o ciclo do dispositivo do ativo e alertas abertos gravados.
  const alertasPorAtivo = new Map();
  for (const a of abertos) {
    if (!alertasPorAtivo.has(a.asset_id)) alertasPorAtivo.set(a.asset_id, []);
    alertasPorAtivo.get(a.asset_id).push(a);
  }
  const estados = new Map(ativosEsc.map(a => [a.id, estadoDoAtivo(a, alertasPorAtivo.get(a.id) ?? [], agoraMs, heartbeatDe(dispositivoDoAtivo(a, dispositivos), config.ciclosHeartbeat, config.heartbeatPadraoS))]));
  const idsAtivosEsc = new Set(ativosEsc.map(a => a.id));
  // Avisos (comunicação e avisos da gestão) são informativos: fora dos contadores de alertas.
  const alertasEsc = abertos.filter(a => idsAtivosEsc.has(a.asset_id) && !TIPOS_AVISO.includes(a.tipo_medicao));
  const criticos = alertasEsc.filter(a => nivelDoAlerta(a) === 'critico');
  const reconhecidos = l => l.filter(a => a.status === STATUS_ALERTA.CONFIRMADO).length;

  // Mapa de ocorrências: alertas criados por edifício e por dia (BRT).
  const dias = [];
  for (let i = DIAS_MAPA - 1; i >= 0; i--) dias.push(diaLocal(new Date(agoraMs - i * 86400000), config.fusoHorario));
  const sitesMapa = site === 'all' ? sites : [site];
  const contagemMapa = new Map(sitesMapa.map(s => [s, new Array(DIAS_MAPA).fill(0)]));
  for (const o of ocorrencias) {
    const at = ativoPorId.get(o.asset_id); if (!at || !contagemMapa.has(siteDoAtivo(at))) continue;
    const i = dias.indexOf(diaLocal(new Date(o.created_at), config.fusoHorario));
    if (i >= 0) contagemMapa.get(siteDoAtivo(at))[i]++;
  }

  // Ativos fora do normal, do mais grave para o menos grave, com a última leitura e a saúde
  // (leituras válidas / recebidas nas últimas 24 h).
  const ordem = e => ESTADOS.indexOf(e);
  // No mesmo estado, climatização (HVAC) primeiro (RN03) e depois os Tier 1.
  const hvac = a => (grupoDoAtivo(a) === 'climatizacao' ? 0 : 1);
  const atencao = ativosEsc.filter(a => estados.get(a.id) !== 'normal')
    .sort((a, b) => ordem(estados.get(a.id)) - ordem(estados.get(b.id)) || hvac(a) - hvac(b) || (b.is_tier_1 ? 1 : 0) - (a.is_tier_1 ? 1 : 0))
    .slice(0, MAX_ATIVOS_ATENCAO);
  const [ultimasDoAtivo, contagensDoAtivo] = await Promise.all([
    Promise.all(atencao.map(a => telemetriaRepo.ultimaLeituraDoAtivo(a.id))),
    Promise.all(atencao.map(a => telemetriaRepo.contarDoAtivo(a.id, desde24))),
  ]);
  const estadosEsc = ativosEsc.map(a => estados.get(a.id));
  const haMin = a => Math.max(0, Math.floor((agoraMs - new Date(a.created_at).getTime()) / 60000));

  const dados = {
    atualizadoEm: agora.toISOString(),
    escopo: site,
    sites: sites.map(s => ({ nome: s, dispositivos: dispositivos.filter(d => siteDe(d) === s).length, alertas: abertos.filter(a => ativoPorId.has(a.asset_id) && siteDoAtivo(ativoPorId.get(a.asset_id)) === s).length })),
    totais: { sites: site === 'all' ? sites.length : 1, ativos: ativosEsc.length, dispositivos: dispEsc.length, conectados: listaDisp.filter(d => d.estado === 'conectado').length },
    energia, agua,
    // Por que o consumo pode estar vazio: leituras nas últimas 24 h, falhas de sensor e última válida.
    diagnostico: { energia: diagEnergia, agua: diagAgua },
    alertas: {
      abertos: alertasEsc.length,
      criticos: criticos.length,
      atencao: alertasEsc.length - criticos.length,
      pendentes: alertasEsc.filter(a => a.status === STATUS_ALERTA.PENDENTE).length,
      // Mais grave primeiro; depois o mais recente.
      lista: alertasEsc
        .map(a => {
          const at = ativoPorId.get(a.asset_id);
          return { id: a.id, titulo: a.title, ativo: at?.name ?? 'Ativo', codigo: at?.asset_code ?? '', site: at ? siteDoAtivo(at) : '', nivel: nivelDoAlerta(a), situacao: a.status, haMin: haMin(a) };
        })
        .sort((x, y) => (x.nivel === 'critico' ? 0 : 1) - (y.nivel === 'critico' ? 0 : 1) || x.haMin - y.haMin),
    },
    reconhecimento: {
      todos: { total: alertasEsc.length, reconhecidos: reconhecidos(alertasEsc) },
      criticos: { total: criticos.length, reconhecidos: reconhecidos(criticos) },
    },
    disponibilidade: {
      percentual: disponibilidade(estadosEsc),
      foraDoNormal: estadosEsc.filter(e => e !== 'normal').length,
      desconectados: estadosEsc.filter(e => e === 'desconectado').length,
    },
    mapa: { dias, linhas: sitesMapa.map(s => ({ site: s, contagens: contagemMapa.get(s) })) },
    ativosAtencao: atencao.map((a, i) => ({
      id: a.id, codigo: a.asset_code, nome: a.name, tipo: a.asset_type, site: siteDoAtivo(a), local: a.locations?.name ?? '',
      hvac: grupoDoAtivo(a) === 'climatizacao', tier1: !!a.is_tier_1,
      estado: estados.get(a.id),
      leitura: ultimasDoAtivo[i] ? { medicao: ultimasDoAtivo[i].tipo_medicao, valor: Number(ultimasDoAtivo[i].valor), unidade: ultimasDoAtivo[i].unidade } : null,
      ultimaComunicacao: a.last_communication_at,
      saude: contagensDoAtivo[i].total ? Math.round((contagensDoAtivo[i].validas / contagensDoAtivo[i].total) * 100) : null,
    })),
    leituras24h: { total: contagem.total, validas: contagem.validas, falhas: contagem.total - contagem.validas },
    ultimasLeituras: recentes.slice(0, ULTIMAS_EXIBIDAS).map(leitura),
    medicoes,
    dispositivos: listaDisp,
    ciclosSemLeitura: config.ciclosHeartbeat,
  };
  cache.set(site, { em: Date.now(), dados });
  return dados;
}

/** Limpa o cache quando chega leitura nova, para o painel mostrar o dado na hora. */
export const invalidarCache = () => cache.clear();
