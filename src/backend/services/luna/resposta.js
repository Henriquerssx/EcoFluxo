// Luna: o que acompanha o texto da resposta (cartões e botões de ação) e o resumo montado sem IA.
import { sig } from './formato.js';
import { contextoValido } from './contexto.js';

/* ---------- Cartões da resposta (aparecem abaixo do texto) ---------- */
const TOM_NIVEL = { critico: 'atencao', atencao: 'atencao', aviso: 'normal', desconectado: 'desconectado' };
const escalaEnergia = kwh => (kwh === null ? ['—', ''] : Math.abs(kwh) < 1 ? [String(sig(kwh * 1000)).replace('.', ','), 'Wh'] : [String(sig(kwh)).replace('.', ','), 'kWh']);
const escalaLitros = l => (l === null ? ['—', ''] : Math.abs(l) < 1 ? [String(sig(l * 1000)).replace('.', ','), 'mL'] : [String(sig(l)).replace('.', ','), 'L']);
export function cartoesDe(resultados) {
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

export function textoSemIA(perfil, r) {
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
