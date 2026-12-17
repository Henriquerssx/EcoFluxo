// Luna: ferramentas de dados que o Gemini pode chamar, isoladas por perfil (RF01, Quadro 3).
// Cada ferramenta recebe o usuário da sessão e filtra o que devolve pelo perfil e pelos prédios dele.
import { montarVisaoGeral } from '../visaoGeralService.js';
import { montarAtivos } from '../ativosService.js';
import { montarAlertas } from '../alertasService.js';
import { fichaDoAlerta, montarCampo } from '../campoService.js';
import { montarComparacao } from '../comparacaoService.js';
import * as fechamento from '../fechamentoService.js';
import { estadoMqtt } from '../mqttService.js';
import { estadoIngestao, tamanhoFila } from '../ingestaoService.js';
import * as telemetriaRepo from '../../repositories/telemetriaRepository.js';
import * as ativosRepo from '../../repositories/ativoRepository.js';
import { siteDoAtivo } from '../../models/ativo.js';
import { GRUPOS } from '../../models/consolidacao.js';
import { brt, dataBr, r2, sig } from './formato.js';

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

const consumo24h = (c, k, un) => (c ? { total: r2(c.total * k), unidade: un, total_24h_anteriores: r2(c.anterior * k), variacao_percentual: r2(c.variacao), pico: { hora: c.pico.rotulo, valor: r2(c.pico.valor * k) }, por_hora: c.porHora.filter(p => p.valor > 0).map(p => ({ hora: p.rotulo, valor: r2(p.valor * k) })) } : null);

/** Nível como a tela do técnico mostra: aviso (comunicação, cartão, sensor, gestão) que não é Crítico vira "aviso". */
const nivelNaTela = a => (a.nivel !== 'critico' && a.tipo === 'aviso' ? 'aviso' : a.nivel);

/** O técnico só vê os prédios dele (app_metadata.predios); os outros perfis veem todos. */
export const doEscopo = (usuario, predio) => usuario?.perfil !== 'tecnico' || (usuario.predios ?? []).includes(predio);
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
export const FONTE = { resumo_painel: 'painel', resumo_indicadores: 'indicadores', indicadores_esg: 'indicadores ESG', listar_ativos: 'ativos', listar_alertas: 'alertas', ficha_alerta: 'ficha do alerta', fila_de_manutencao: 'fila de manutenção', diagnostico_ativo: 'diagnóstico do ativo', historico_medicao: 'histórico', saude_fluxo: 'fluxo de dados', fechamento_d1: 'fechamento D-1' };
