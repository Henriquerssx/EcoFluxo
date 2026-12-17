// Fechamento automático do consumo de ontem (D-1), para o gestor e o consultor(a) ESG: toda noite,
// logo depois da meia-noite (BRT), o backend soma a energia (kWh) e a água (m³) de cada edifício no dia
// que terminou, pela mesma regra do painel e da comparação (diferença do acumulado entre as fronteiras
// do dia, só leituras válidas, services/comparacaoService.js), e grava o resultado na tabela
// fechamentos_diarios (database/fechamento-diario.sql). De manhã os relatórios já estão prontos, sem
// esperar o cálculo.
//   - Idempotente: um fechamento por dia e por edifício (unique dia + edificio). Fechar o mesmo dia de
//     novo só regrava os mesmos números (ou números melhores, se chegaram leituras atrasadas do cartão SD).
//   - Recuperação: se o servidor estava desligado à meia-noite (deploy, plano gratuito que dorme), ao
//     ligar ele fecha os dias que faltam (até DIAS_RECUPERACAO para trás). Quem abre o relatório antes
//     disso também não fica sem o D-1: ele é fechado na hora do pedido.
//   - Sem a tabela no banco (migração ainda não aplicada), os fechamentos ficam na memória do servidor
//     e o aviso aparece no log; a tela funciona do mesmo jeito.
// Emissões e custo usam a referência do Inteli no código (models/sustentabilidade.js).
import * as fechamentosRepo from '../repositories/fechamentoRepository.js';
import { bancoConfigurado } from '../repositories/banco.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import { REFERENCIA_INTELI } from '../models/sustentabilidade.js';
import { consumoNoPeriodo } from './comparacaoService.js';

const DIA_MS = 86400000;
const OFFSET_BRT = '-03:00';               // Brasília sem horário de verão desde 2019 (config.fusoHorario)
const HORA_FECHAMENTO_MIN = 5;             // 00:05 BRT: dá tempo de a última leitura do dia chegar
export const DIAS_RECUPERACAO = 7;
// Mês consolidado do consultor (RF12; RNF01: 30 dias de D-1 formam o mês): ao ligar, fecha os 30 dias.
export const DIAS_MES = 30;
export const MAX_DIAS_CONSULTA = 90;
const TABELA = 'fechamentos_diarios';

const memoria = new Map();                 // 'dia|edificio' -> fechamento (sem a tabela no banco)
let semTabela = false;
const fechando = new Map();                // dia -> Promise (pedidos iguais aproveitam o mesmo cálculo)

/** Dia civil em Brasília (AAAA-MM-DD) de um instante. */
export function diaBrt(agora = new Date()) {
  return new Date(agora.getTime() - 3 * 3600000).toISOString().slice(0, 10);
}
/** Dia anterior ao informado (AAAA-MM-DD). */
export const diaAnterior = (dia, n = 1) => new Date(Date.parse(dia + 'T00:00:00Z') - n * DIA_MS).toISOString().slice(0, 10);
/** Janela do dia em Brasília: [00:00, 24:00) BRT. */
export const janelaDoDia = dia => { const inicio = new Date(dia + 'T00:00:00' + OFFSET_BRT); return { inicio, fim: new Date(inicio.getTime() + DIA_MS) }; };
/** O dia de ontem (D-1) em Brasília. */
export const ontem = (agora = new Date()) => diaAnterior(diaBrt(agora));

/** Milissegundos até a próxima execução (00:05 BRT de amanhã, ou de hoje se ainda não passou). */
export function msAteProximoFechamento(agora = new Date()) {
  const hoje = janelaDoDia(diaBrt(agora)).inicio.getTime() + HORA_FECHAMENTO_MIN * 60000;
  return (agora.getTime() < hoje ? hoje : hoje + DIA_MS) - agora.getTime();
}

const arred = (v, c) => (v === null || v === undefined ? null : Number(v.toFixed(c)));

/** Números do fechamento de um edifício (energia, água, emissões, custo e qualidade do dia). */
export function montarLinha(dia, edificio, c, agora = new Date()) {
  const ref = REFERENCIA_INTELI;
  const energia = c?.energiaKwh ?? null, agua = c?.aguaM3 ?? null;
  return {
    dia, edificio,
    energia_kwh: arred(energia, 4),
    agua_m3: arred(agua, 4),
    emissao_kg: energia === null ? null : arred(energia * ref.fatorEmissao.kgKwh, 3),
    custo_energia: energia === null ? null : arred(energia * ref.tarifas.energiaKwh, 2),
    custo_agua: agua === null ? null : arred(agua * ref.tarifas.aguaM3, 2),
    dispositivos: c?.dispositivos ?? 0,
    // Edifício sem medidor desse tipo (nenhuma leitura dele) não deixa o dia parcial: não há o que medir.
    energia_completa: energia === null || (c?.diasComDados?.energia ?? 0) >= 1,
    agua_completa: agua === null || (c?.diasComDados?.agua ?? 0) >= 1,
    fechado_em: agora.toISOString(),
  };
}

async function edificios() {
  const locais = await ativosRepo.listarLocais();
  return [...new Set(locais.map(l => l.building_name || 'Sem edifício'))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

const tabelaFaltando = error => ['42P01', 'PGRST205', 'PGRST204'].includes(error?.code);
function avisarSemTabela(error) {
  if (!semTabela) console.warn('[fechamento] tabela ' + TABELA + ' indisponível (' + (error?.message ?? 'sem banco') + '): aplique database/fechamento-diario.sql no Supabase. Fechamentos mantidos na memória até lá.');
  semTabela = true;
}

async function gravar(linhas) {
  for (const l of linhas) memoria.set(l.dia + '|' + l.edificio, l);
  if (!bancoConfigurado() || semTabela || !linhas.length) return;
  const { error } = await fechamentosRepo.gravar(linhas);
  if (error) { if (tabelaFaltando(error)) avisarSemTabela(error); else throw new Error('gravar fechamento: ' + error.message); }
}

async function lerPeriodo(de, ate) {
  if (bancoConfigurado() && !semTabela) {
    const { data, error } = await fechamentosRepo.lerPeriodo(de, ate);
    if (!error) {
      for (const l of data) memoria.set(l.dia + '|' + l.edificio, l);
      return data;
    }
    if (tabelaFaltando(error)) avisarSemTabela(error); else throw new Error('ler fechamentos: ' + error.message);
  }
  return [...memoria.values()].filter(l => l.dia >= de && l.dia <= ate);
}

/** Fecha um dia (todos os edifícios) e grava. Pedidos simultâneos do mesmo dia esperam o mesmo cálculo. */
export function fecharDia(dia, agora = new Date()) {
  if (fechando.has(dia)) return fechando.get(dia);
  const p = (async () => {
    const { inicio, fim } = janelaDoDia(dia);
    const nomes = await edificios();
    const linhas = [];
    for (const nome of nomes) linhas.push(montarLinha(dia, nome, await consumoNoPeriodo(nome, inicio, fim), agora));
    await gravar(linhas);
    return linhas;
  })().finally(() => fechando.delete(dia));
  fechando.set(dia, p);
  return p;
}

/** Fecha os dias que faltam entre D-n e D-1 (recuperação ao ligar o servidor). Devolve os dias fechados. */
export async function recuperarFaltantes(agora = new Date(), n = DIAS_RECUPERACAO) {
  const ate = ontem(agora), de = diaAnterior(ate, n - 1);
  const feitos = new Set((await lerPeriodo(de, ate)).map(l => l.dia));
  const fechados = [];
  for (let i = n - 1; i >= 0; i--) {
    const dia = diaAnterior(ate, i);
    if (!feitos.has(dia)) { await fecharDia(dia, agora); fechados.push(dia); }
  }
  return fechados;
}

/** Recalcula fechamentos existentes quando chegam leituras atrasadas de dias já encerrados. */
export async function recalcularDias(dias, agora = new Date()) {
  const ate = ontem(agora), de = diaAnterior(ate, MAX_DIAS_CONSULTA - 1);
  const unicos = [...new Set(dias)].filter(dia => typeof dia === 'string' && dia >= de && dia <= ate).sort();
  const recalculados = [];
  for (const dia of unicos) {
    await fecharDia(dia, agora);
    recalculados.push(dia);
  }
  return recalculados;
}

/** Reconstruções de hora podem mover amostras de qualquer um dos dias cobertos pela recuperação. */
export async function recalcularRecentes(agora = new Date(), n = DIAS_RECUPERACAO) {
  const ate = ontem(agora);
  const quantidade = Math.min(Math.max(Math.trunc(Number(n)) || DIAS_RECUPERACAO, 1), MAX_DIAS_CONSULTA);
  const dias = Array.from({ length: quantidade }, (_, i) => diaAnterior(ate, i));
  return recalcularDias(dias, agora);
}

const somar = (ls, campo) => (ls.every(l => l[campo] === null || l[campo] === undefined) ? null : arred(ls.reduce((a, l) => a + Number(l[campo] ?? 0), 0), 4));
const paraEdificio = l => ({
  nome: l.edificio,
  energiaKwh: l.energia_kwh === null ? null : Number(l.energia_kwh),
  aguaM3: l.agua_m3 === null ? null : Number(l.agua_m3),
  emissaoKg: l.emissao_kg === null ? null : Number(l.emissao_kg),
  custoEnergia: l.custo_energia === null ? null : Number(l.custo_energia),
  custoAgua: l.custo_agua === null ? null : Number(l.custo_agua),
  dispositivos: l.dispositivos,
  completo: { energia: !!l.energia_completa, agua: !!l.agua_completa },
});

/**
 * Relatório dos fechamentos (gestor e consultor): os últimos `dias` dias fechados, do mais recente para
 * o mais antigo, com o total do portfólio e cada edifício. Se o D-1 ainda não foi fechado (servidor
 * acabou de ligar), fecha na hora.
 */
export async function listarFechamentos(dias = 7, agora = new Date()) {
  const n = Math.min(Math.max(Math.trunc(Number(dias)) || 7, 1), MAX_DIAS_CONSULTA);
  const ate = ontem(agora), de = diaAnterior(ate, n - 1);
  let linhas = await lerPeriodo(de, ate);
  if (!linhas.some(l => l.dia === ate)) linhas = [...(await fecharDia(ate, agora)), ...linhas.filter(l => l.dia !== ate)];
  const porDia = new Map();
  for (const l of linhas) { if (!porDia.has(l.dia)) porDia.set(l.dia, []); porDia.get(l.dia).push(l); }
  const fechamentos = [...porDia.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([dia, ls]) => {
    ls.sort((a, b) => a.edificio.localeCompare(b.edificio, 'pt-BR'));
    return {
      dia,
      fechadoEm: ls.reduce((m, l) => (String(l.fechado_em) > m ? String(l.fechado_em) : m), ''),
      total: {
        energiaKwh: somar(ls, 'energia_kwh'), aguaM3: somar(ls, 'agua_m3'), emissaoKg: somar(ls, 'emissao_kg'),
        custoEnergia: somar(ls, 'custo_energia'), custoAgua: somar(ls, 'custo_agua'),
      },
      completo: { energia: ls.every(l => l.energia_completa), agua: ls.every(l => l.agua_completa) },
      edificios: ls.map(paraEdificio),
    };
  });
  return {
    referencia: ate,
    proximoFechamento: new Date(agora.getTime() + msAteProximoFechamento(agora)).toISOString(),
    persistido: !semTabela && bancoConfigurado(),
    metodologia: {
      janela: '00:00 a 24:00 (BRT) do dia anterior',
      regra: 'Diferença do acumulado entre as fronteiras do dia, somente leituras válidas (RN08)',
      fatorEmissaoKgKwh: REFERENCIA_INTELI.fatorEmissao.kgKwh,
      fonteEmissao: REFERENCIA_INTELI.fatorEmissao.fonte,
      tarifaEnergia: REFERENCIA_INTELI.tarifas.energiaKwh,
      tarifaAgua: REFERENCIA_INTELI.tarifas.aguaM3,
      fonteTarifas: REFERENCIA_INTELI.tarifas.fonte,
    },
    fechamentos,
  };
}

/**
 * Agenda o fechamento no ciclo de vida do servidor: recupera os dias que faltam pouco depois de ligar e
 * fecha o D-1 todo dia às 00:05 BRT (o próximo horário é recalculado a cada execução, sem acumular atraso).
 */
export function iniciarFechamento() {
  const log = err => console.warn('[fechamento] ' + err.message);
  setTimeout(() => {
    recuperarFaltantes(new Date(), DIAS_MES).then(d => { if (d.length) console.log('[fechamento] recuperado(s): ' + d.join(', ')); }, log);
  }, 45000).unref();
  let timer;
  const agendar = () => {
    timer = setTimeout(() => {
      const dia = ontem();
      fecharDia(dia).then(ls => console.log('[fechamento] ' + dia + ' fechado: ' + ls.length + ' edifício(s)'), log).finally(agendar);
    }, msAteProximoFechamento()).unref();
  };
  agendar();
  return () => clearTimeout(timer);
}

/** Só para os testes. */
export function _reiniciar() { memoria.clear(); fechando.clear(); semTabela = false; }
