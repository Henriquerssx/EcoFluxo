// Comparação entre edifícios, para o Consultor(a) ESG: consumo de energia e de água de cada edifício no
// período, pela mesma regra do painel (diferença do acumulado entre fronteiras, só com leituras válidas).
// A intensidade por área útil (EUI/WUI) e por colaborador fica para quando esses cadastros existirem.
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import { completarInicio, consumoPorIntervalo, paraKwh, paraM3 } from './calculos.js';

const DIA_MS = 86400000;
const CACHE_MS = 60000;
const cache = new Map();

/** Consumo total de um dispositivo entre as fronteiras (dias), com o início parcial do primeiro dia. */
async function consumoDoDispositivo(d, tipo, converter, fronteiras) {
  const lidos = await Promise.all(fronteiras.map(p => telemetriaRepo.ultimoValorAte(d.id, tipo, p.toISOString())));
  let valores = lidos.map(l => (l ? converter(Number(l.valor), l.unidade) : null));
  const j = valores.findIndex(v => v !== null);
  if (j > 0) {
    const p = await telemetriaRepo.primeiroValorDesde(d.id, tipo, fronteiras[j - 1].toISOString());
    const primeira = p ? { valor: converter(Number(p.valor), p.unidade), em: new Date(p.recorded_at) } : null;
    if (primeira && primeira.valor !== null) valores = completarInicio(valores, fronteiras, primeira);
  }
  if (j < 0) return null;
  return consumoPorIntervalo(valores).reduce((a, b) => a + b, 0);
}

const somaOuNull = lista => (lista.every(v => v === null) ? null : lista.reduce((a, v) => a + (v ?? 0), 0));

/**
 * @param {number} dias  período, em dias (7 ou 30)
 */
export async function montarComparacao(dias = 30) {
  const n = [7, 30].includes(Number(dias)) ? Number(dias) : 30;
  const salvo = cache.get(n);
  if (salvo && Date.now() - salvo.em < CACHE_MS) return salvo.dados;

  const agora = Date.now();
  const fronteiras = Array.from({ length: n + 1 }, (_, i) => new Date(agora - (n - i) * DIA_MS));
  const [locais, ativos, dispositivos] = await Promise.all([ativosRepo.listarLocais(), ativosRepo.listarComLocal(), dispositivosRepo.listarAtivos()]);
  const localDoAtivo = new Map(ativos.map(a => [a.id, a.location_id]));

  // Edifícios: locais com o mesmo building_name.
  const edificios = new Map();
  for (const l of locais) {
    const nome = l.building_name || 'Sem edifício';
    if (!edificios.has(nome)) edificios.set(nome, { nome, locais: new Set() });
    edificios.get(nome).locais.add(l.id);
  }

  const lista = await Promise.all([...edificios.values()].map(async e => {
    const disp = dispositivos.filter(d => e.locais.has(d.location_id ?? localDoAtivo.get(d.asset_id)));
    const [energias, aguas] = await Promise.all([
      Promise.all(disp.map(d => consumoDoDispositivo(d, 'energia_acumulada', paraKwh, fronteiras))),
      Promise.all(disp.map(d => consumoDoDispositivo(d, 'volume_acumulado', paraM3, fronteiras))),
    ]);
    return { nome: e.nome, dispositivos: disp.length, energiaKwh: somaOuNull(energias), aguaM3: somaOuNull(aguas) };
  }));

  const dados = { atualizadoEm: new Date(agora).toISOString(), dias: n, edificios: lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) };
  cache.set(n, { em: Date.now(), dados });
  return dados;
}
