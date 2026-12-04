// Comparação entre edifícios (consultor(a) ESG): consumo de energia e de água de cada edifício no
// período, pela mesma regra do painel (diferença do acumulado entre fronteiras diárias, só com leituras
// válidas, RN08), normalizado por área útil e por ocupante (RN05), com a série diária, a qualidade dos
// dados, as emissões de escopo 2 e a rastreabilidade de cada número até o ativo, o dispositivo e o
// sensor de origem. O índice ponderado (inspirado no LEED O+M) está em models/sustentabilidade.js.
// Custo: cada dispositivo pede uma leitura por fronteira (31 em 30 dias) e por medição. As consultas
// passam por uma fila com no máximo CONCORRENCIA simultâneas, pedidos iguais em andamento reaproveitam
// o mesmo cálculo, e o resultado fica em cache até chegar leitura nova (no máximo um recálculo a cada
// RECALCULO_MIN_MS).
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import { ativoDaLeitura } from '../models/consolidacao.js';
import { CADASTRO_REFERENCIA, PESOS, META_QUALIDADE, PONTOS_LEED, REFERENCIA_INTELI, alertasSustentabilidade, mediana, pontuar } from '../models/sustentabilidade.js';
import { completarInicio, consumoPorIntervalo, paraKwh, paraM3 } from './calculos.js';
import { maximosDoAcumulado } from '../models/sensoresAgua.js';

const DIA_MS = 86400000;
const CACHE_MS = 60000;          // validade sem leitura nova
const RECALCULO_MIN_MS = 15000;  // com leitura nova, recalcula no máximo a cada 15 s
const CONCORRENCIA = 8;          // consultas simultâneas ao Supabase
const PERIODOS = [7, 30, 90];
const ACUMULADOS = ['energia_acumulada', 'volume_acumulado'];
// Medições de consumo que o consultor rastreia (as operacionais ficam com o gestor e a manutenção).
const MEDICOES_CONSUMO = ['energia_acumulada', 'potencia_ativa', 'volume_acumulado', 'vazao_instantanea', 'volume_periodo'];
const LEITURAS_RECENTES = 500;
const cache = new Map();         // dias -> { em, dados, velho }
const emAndamento = new Map();   // dias -> Promise

/** Leitura nova gravada (ingestão): o próximo pedido recalcula, respeitando o intervalo mínimo. */
export function invalidarCache() {
  for (const c of cache.values()) c.velho = true;
}

/** Fila simples: executa no máximo n funções assíncronas ao mesmo tempo. */
export function limitar(n) {
  let ativos = 0;
  const fila = [];
  const proximo = () => {
    if (ativos >= n || !fila.length) return;
    ativos++;
    const { fn, ok, erro } = fila.shift();
    fn().then(ok, erro).finally(() => { ativos--; proximo(); });
  };
  return fn => new Promise((ok, erro) => { fila.push({ fn, ok, erro }); proximo(); });
}

/**
 * Consumo de um dispositivo em cada dia (intervalo entre fronteiras), com o início parcial do primeiro
 * dia, e quais dias têm leitura dentro do próprio dia (um prédio parado repete o último acumulado em
 * todas as fronteiras: esses dias não contam como dias com dados). null se não houve leitura válida.
 * @returns {Promise<{ porDia: number[], comDados: boolean[] } | null>}
 */
async function consumoDoDispositivo(d, tipo, converter, fronteiras, fila) {
  const lidos = await Promise.all(fronteiras.map(p => fila(() => telemetriaRepo.ultimoValorAte(d.id, tipo, p.toISOString()))));
  let valores = lidos.map(l => (l ? converter(Number(l.valor), l.unidade) : null));
  const j = valores.findIndex(v => v !== null);
  if (j > 0) {
    const p = await fila(() => telemetriaRepo.primeiroValorDesde(d.id, tipo, fronteiras[j - 1].toISOString()));
    const primeira = p ? { valor: converter(Number(p.valor), p.unidade), em: new Date(p.recorded_at) } : null;
    if (primeira && primeira.valor !== null) valores = completarInicio(valores, fronteiras, primeira);
  }
  if (j < 0) return null;
  const lidaNoDia = i => !!lidos[i + 1] && new Date(lidos[i + 1].recorded_at) > fronteiras[i];
  // Água (#218): sem somar a troca de sensor nem salto maior que o sensor mede entre as duas leituras.
  const maximos = tipo === 'volume_acumulado' ? maximosDoAcumulado(lidos, fronteiras) : null;
  return { porDia: consumoPorIntervalo(valores, lidos.map(l => l?.sensor_id ?? null), maximos), comDados: valores.slice(0, -1).map((v, i) => v !== null && valores[i + 1] !== null && lidaNoDia(i)) };
}

/** Fator de emissão do escopo 2: a referência do Inteli no código (MCTI, média anual do SIN de 2023). */
const fatorEmissao = () => REFERENCIA_INTELI.fatorEmissao;

const total = s => (s ? s.porDia.reduce((a, b) => a + b, 0) : null);
const somaOuNull = lista => (lista.every(v => v === null) ? null : lista.reduce((a, v) => a + (v ?? 0), 0));
/** Série diária do edifício (soma dos dispositivos) e quantos dias têm dados de todos os que mediram. */
function serieDoEdificio(series, n) {
  const com = series.filter(Boolean);
  if (!com.length) return { porDia: null, diasComDados: 0 };
  const porDia = Array.from({ length: n }, (_, i) => com.reduce((a, s) => a + s.porDia[i], 0));
  const diasComDados = porDia.filter((_, i) => com.every(s => s.comDados[i])).length;
  return { porDia, diasComDados };
}
/** Soma de um cadastro dos locais (área, ocupação); null se nenhum local tiver o valor. */
const somarCadastro = (locais, campo) => {
  const v = locais.map(l => Number(l[campo])).filter(x => Number.isFinite(x) && x > 0);
  return v.length ? v.reduce((a, b) => a + b, 0) : null;
};

/**
 * Consumo medido de um edifício entre dois instantes (validação de faturas): energia em kWh, água em
 * m³ e dias com dados, pela mesma regra da comparação (diferença do acumulado entre fronteiras
 * diárias, só leituras válidas). null se o edifício não existir.
 */
export async function consumoNoPeriodo(nomeEdificio, inicio, fim) {
  const fila = limitar(CONCORRENCIA);
  const [locais, ativos, dispositivos] = await Promise.all([ativosRepo.listarLocais(), ativosRepo.listarComLocal(), dispositivosRepo.listarAtivos()]);
  const doEdificio = locais.filter(l => (l.building_name || 'Sem edifício') === nomeEdificio);
  if (!doEdificio.length) return null;
  const idsLocais = new Set(doEdificio.map(l => l.id));
  const localDoAtivo = new Map(ativos.map(a => [a.id, a.location_id]));
  const disp = dispositivos.filter(d => idsLocais.has(d.location_id ?? localDoAtivo.get(d.asset_id)));
  const fronteiras = [];
  for (let t = inicio.getTime(); t < fim.getTime(); t += DIA_MS) fronteiras.push(new Date(t));
  fronteiras.push(fim);
  const n = fronteiras.length - 1;
  const [energias, aguas] = await Promise.all([
    Promise.all(disp.map(d => consumoDoDispositivo(d, 'energia_acumulada', paraKwh, fronteiras, fila))),
    Promise.all(disp.map(d => consumoDoDispositivo(d, 'volume_acumulado', paraM3, fronteiras, fila))),
  ]);
  const se = serieDoEdificio(energias, n), sa = serieDoEdificio(aguas, n);
  return {
    dias: n, dispositivos: disp.length,
    energiaKwh: somaOuNull(energias.map(total)), aguaM3: somaOuNull(aguas.map(total)),
    diasComDados: { energia: se.diasComDados, agua: sa.diasComDados },
  };
}

/**
 * @param {number} dias  período, em dias (7, 30 ou 90)
 */
export async function montarComparacao(dias = 30) {
  const n = PERIODOS.includes(Number(dias)) ? Number(dias) : 30;
  const salvo = cache.get(n);
  const idade = salvo ? Date.now() - salvo.em : Infinity;
  if (salvo && (idade < RECALCULO_MIN_MS || (!salvo.velho && idade < CACHE_MS))) return salvo.dados;
  if (!emAndamento.has(n)) emAndamento.set(n, calcular(n).finally(() => emAndamento.delete(n)));
  return emAndamento.get(n);
}

async function calcular(n) {
  const fila = limitar(CONCORRENCIA);
  const agora = Date.now();
  const fronteiras = Array.from({ length: n + 1 }, (_, i) => new Date(agora - (n - i) * DIA_MS));
  const desde = fronteiras[0].toISOString();
  const [locais, ativos, dispositivos] = await Promise.all([ativosRepo.listarLocais(), ativosRepo.listarComLocal(), dispositivosRepo.listarAtivos()]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  const localDoAtivo = new Map(ativos.map(a => [a.id, a.location_id]));

  // Edifícios: locais com o mesmo building_name; área e ocupação somam os locais cadastrados.
  const edificios = new Map();
  for (const l of locais) {
    const nome = l.building_name || 'Sem edifício';
    if (!edificios.has(nome)) edificios.set(nome, { nome, locais: [] });
    edificios.get(nome).locais.push(l);
  }

  // Última leitura de cada medição de consumo de cada dispositivo (rastreabilidade).
  const recentes = await telemetriaRepo.ultimasLeituras(dispositivos.map(d => d.id), LEITURAS_RECENTES).catch(() => []);
  const ultima = new Map();
  for (const l of recentes) {
    const k = l.device_id + '|' + l.tipo_medicao;
    if (MEDICOES_CONSUMO.includes(l.tipo_medicao) && !ultima.has(k)) ultima.set(k, l);
  }

  const lista = await Promise.all([...edificios.values()].map(async e => {
    const idsLocais = new Set(e.locais.map(l => l.id));
    const disp = dispositivos.filter(d => idsLocais.has(d.location_id ?? localDoAtivo.get(d.asset_id)));
    const [energias, aguas, leituras] = await Promise.all([
      Promise.all(disp.map(d => consumoDoDispositivo(d, 'energia_acumulada', paraKwh, fronteiras, fila))),
      Promise.all(disp.map(d => consumoDoDispositivo(d, 'volume_acumulado', paraM3, fronteiras, fila))),
      fila(() => telemetriaRepo.contarMedicoesDesde(disp.map(d => d.id), ACUMULADOS, desde)),
    ]);
    const se = serieDoEdificio(energias, n), sa = serieDoEdificio(aguas, n);
    const energiaKwh = somaOuNull(energias.map(total));
    const fontes = disp.flatMap((d, k) => MEDICOES_CONSUMO.map(m => {
      const l = ultima.get(d.id + '|' + m);
      const serie = m === 'energia_acumulada' ? energias[k] : m === 'volume_acumulado' ? aguas[k] : null;
      if (!l && !serie) return null;
      const ativo = ativoPorId.get(ativoDaLeitura(m, d, ativos, ativoPorId));
      return {
        medicao: m,
        ativo: ativo ? { codigo: ativo.asset_code, nome: ativo.name } : null,
        dispositivo: d.device_code ?? '', sensor: l?.sensor_id ?? null,
        ultima: l ? { valor: Number(l.valor), unidade: l.unidade, status: l.status, em: l.recorded_at, horaOrigem: l.hora_origem ?? 'dispositivo' } : null,
        // Contribuição para o total do edifício no período (só os acumulados entram nos totais).
        consumo: serie ? total(serie) : null,
        unidadeConsumo: m === 'energia_acumulada' ? 'kWh' : m === 'volume_acumulado' ? 'm³' : null,
        diasComDados: serie ? serie.comDados.filter(Boolean).length : null,
      };
    })).filter(Boolean);
    // Cadastro do banco; sem ele, a referência de teste do edifício (Bancada de testes = Inteli).
    const ref = CADASTRO_REFERENCIA[e.nome] ?? null;
    const areaM2 = somarCadastro(e.locais, 'area_m2') ?? ref?.areaM2 ?? null;
    const ocupantes = somarCadastro(e.locais, 'occupants_count') ?? ref?.ocupantes ?? null;
    const usouReferencia = !!ref && (somarCadastro(e.locais, 'area_m2') === null || somarCadastro(e.locais, 'occupants_count') === null);
    return {
      nome: e.nome, locais: e.locais.length, dispositivos: disp.length,
      areaM2, ocupantes, referenciaCadastro: usouReferencia ? ref.fonte : null,
      energiaKwh, aguaM3: somaOuNull(aguas.map(total)),
      emissoesKgCo2e: energiaKwh !== null ? energiaKwh * fatorEmissao().kgKwh : null,
      porDia: { energia: se.porDia, agua: sa.porDia },
      diasComDados: { energia: se.diasComDados, agua: sa.diasComDados },
      leituras,
      fontes,
    };
  }));

  // Benchmark dos alertas: a referência do Inteli (models/sustentabilidade.js) ou, sem ela, a mediana
  // do portfólio com dois ou mais edifícios.
  const pontuados = pontuar(lista, n);
  const ref = REFERENCIA_INTELI.benchmark;
  const bench = {
    euiKwhM2Ano: ref.euiKwhM2Ano ?? (pontuados.length > 1 ? mediana(pontuados.map(e => e.intensidades.euiAnualKwhM2)) : null),
    aguaLOcupanteDia: ref.aguaLOcupanteDia ?? (pontuados.length > 1 ? mediana(pontuados.map(e => e.intensidades.litrosPorOcupanteDia)) : null),
  };
  bench.fonte = ref.euiKwhM2Ano || ref.aguaLOcupanteDia ? ref.fonte : bench.euiKwhM2Ano !== null || bench.aguaLOcupanteDia !== null ? 'mediana do portfólio' : null;
  const dados = {
    atualizadoEm: new Date(agora).toISOString(), dias: n,
    inicioDosDias: fronteiras.slice(0, -1).map(f => f.toISOString()),
    metodologia: { pesos: PESOS, pontosLeed: PONTOS_LEED, metaQualidade: META_QUALIDADE, fatorEmissaoKgKwh: fatorEmissao().kgKwh, fonteFatorEmissao: fatorEmissao().fonte, benchmark: bench, tarifas: REFERENCIA_INTELI.tarifas },
    edificios: pontuados.map(e => ({ ...e, alertas: alertasSustentabilidade(e, n, bench) })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  };
  cache.set(n, { em: Date.now(), dados, velho: false });
  return dados;
}
