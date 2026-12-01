// Indicadores de sustentabilidade por edifício (RF12, RN05) e o índice ponderado da comparação.
//
// Régua inspirada no desempenho operacional do LEED v4.1 O+M (plataforma Arc), que compara edifícios
// pela intensidade de consumo, e não pelo total:
//   - Energia (33 pontos no LEED): metade por área útil (kWh/m²) e metade por ocupante (kWh/ocupante).
//     O LEED usa emissões (CO2e); como todos os edifícios estão na mesma rede (SIN), o fator de emissão
//     é o mesmo e a proporção entre eles não muda.
//   - Água (15 pontos no LEED): por ocupante (L/ocupante·dia).
// Resíduos, transporte e experiência humana não são medidos pela plataforma: ficam fora do índice e
// não são estimados. Os pesos são proporcionais aos pontos: energia 33/48 e água 15/48.
//
// Critérios para entrar no índice (um edifício que falha em qualquer um aparece com o motivo, sem nota):
//   1. área útil e ocupação cadastradas (RN05);
//   2. energia e água medidas no período;
//   3. pelo menos 95% de leituras válidas (RN08, meta da Tabela 1 / RNF01);
//   4. pelo menos 95% dos dias do período com dados (um prédio que ficou offline não parece econômico);
//   5. ao menos dois edifícios elegíveis (sem par, não há comparação).
// A nota de cada critério vai de 0 a 100: 100 é a menor intensidade entre os elegíveis e os demais
// recebem a proporção (melhor / próprio).

export const PONTOS_LEED = { energia: 33, agua: 15 };

/**
 * Área e ocupação de referência para teste (RN05), por edifício, usadas quando o cadastro em locations
 * está vazio. A "Bancada de testes" fica no Inteli, então usa os dados públicos do campus
 * (documentação, seção 3.4.4.3):
 *   - área: 10.000 m², área total do campus informada pelo Inteli (inteli.edu.br/en/campus);
 *   - ocupação: 452 alunos matriculados após o processo seletivo de 2024 (Relatório Institucional 2024).
 * O valor cadastrado no banco, quando existir, tem prioridade.
 */
export const CADASTRO_REFERENCIA = {
  'Bancada de testes': { areaM2: 10000, ocupantes: 452, fonte: 'Referência Inteli: 10.000 m² de campus e 452 alunos matriculados (2024)' },
};
const TOTAL = PONTOS_LEED.energia + PONTOS_LEED.agua;
export const PESOS = { energia: PONTOS_LEED.energia / TOTAL, agua: PONTOS_LEED.agua / TOTAL };
export const META_QUALIDADE = 0.95;
const ANO = 365;

const div = (a, b) => (a === null || a === undefined || !b ? null : a / b);

/**
 * Intensidades de consumo do edifício no período (null quando falta o dado ou o cadastro).
 * @param {{ energiaKwh: number|null, aguaM3: number|null, areaM2: number|null, ocupantes: number|null }} e
 * @param {number} dias
 */
export function intensidades(e, dias) {
  const eui = div(e.energiaKwh, e.areaM2), wui = div(e.aguaM3, e.areaM2);
  return {
    euiKwhM2: eui,
    euiAnualKwhM2: eui === null ? null : (eui * ANO) / dias,
    kwhPorOcupante: div(e.energiaKwh, e.ocupantes),
    wuiM3M2: wui,
    wuiAnualM3M2: wui === null ? null : (wui * ANO) / dias,
    litrosPorOcupanteDia: e.aguaM3 === null || !e.ocupantes ? null : (e.aguaM3 * 1000) / e.ocupantes / dias,
  };
}

/**
 * Qualidade dos dados do edifício: fração de leituras válidas e de dias com dados (a menor entre
 * energia e água). null quando não houve leitura.
 */
export function qualidade(e, dias) {
  const l = e.leituras ?? { total: 0, validas: 0 };
  const cob = e.diasComDados ?? { energia: 0, agua: 0 };
  return {
    validas: l.total ? l.validas / l.total : null,
    cobertura: dias ? Math.min(cob.energia ?? 0, cob.agua ?? 0) / dias : null,
  };
}

/** Motivos que impedem o edifício de entrar no índice (lista vazia: elegível). */
export function motivosInelegivel(e, dias) {
  const m = [];
  if (!e.areaM2) m.push('Área útil não cadastrada');
  if (!e.ocupantes) m.push('Ocupação não cadastrada');
  if (e.energiaKwh === null) m.push('Sem energia medida no período');
  if (e.aguaM3 === null) m.push('Sem água medida no período');
  // Consumo zero ganharia nota 100 e zeraria os demais: sem consumo medido, não há comparação justa.
  if (e.energiaKwh === 0) m.push('Consumo de energia zero no período');
  if (e.aguaM3 === 0) m.push('Consumo de água zero no período');
  const q = qualidade(e, dias);
  if (q.validas === null) m.push('Sem leituras no período');
  else if (q.validas < META_QUALIDADE) m.push('Leituras válidas abaixo de 95%');
  if (q.cobertura !== null && q.cobertura < META_QUALIDADE && e.energiaKwh !== null && e.aguaM3 !== null) m.push('Menos de 95% dos dias com dados');
  return m;
}

const notaRelativa = (melhor, proprio) => (proprio === null || melhor === null ? null : proprio <= 0 ? 100 : Math.min(100, (melhor / proprio) * 100));
const menor = lista => (lista.length ? Math.min(...lista) : null);

/**
 * Índice ponderado de cada edifício. Devolve uma cópia com intensidades, qualidade, motivos, notas
 * (energia, água), índice (0 a 100) e posição; quem não é elegível fica com índice null.
 * @param {object[]} edificios
 * @param {number} dias
 */
export function pontuar(edificios, dias) {
  const base = edificios.map(e => ({ ...e, intensidades: intensidades(e, dias), qualidade: qualidade(e, dias), motivos: motivosInelegivel(e, dias) }));
  const elegiveis = base.filter(e => !e.motivos.length);
  if (elegiveis.length < 2) {
    for (const e of elegiveis) e.motivos = ['É preciso ao menos dois edifícios elegíveis para comparar'];
    return base.map(e => ({ ...e, notas: null, indice: null, posicao: null }));
  }
  const pos = v => v.filter(x => x !== null && x >= 0);
  const melhorEui = menor(pos(elegiveis.map(e => e.intensidades.euiKwhM2)));
  const melhorKwhOc = menor(pos(elegiveis.map(e => e.intensidades.kwhPorOcupante)));
  const melhorAgua = menor(pos(elegiveis.map(e => e.intensidades.litrosPorOcupanteDia)));
  const pontuados = base.map(e => {
    if (e.motivos.length) return { ...e, notas: null, indice: null, posicao: null };
    const energia = (notaRelativa(melhorEui, e.intensidades.euiKwhM2) + notaRelativa(melhorKwhOc, e.intensidades.kwhPorOcupante)) / 2;
    const agua = notaRelativa(melhorAgua, e.intensidades.litrosPorOcupanteDia);
    return { ...e, notas: { energia, agua }, indice: PESOS.energia * energia + PESOS.agua * agua, posicao: null };
  });
  [...pontuados].filter(e => e.indice !== null).sort((a, b) => b.indice - a.indice).forEach((e, i) => { e.posicao = i + 1; });
  return pontuados;
}
