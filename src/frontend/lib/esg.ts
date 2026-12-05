// Conjuntos de dados da consultoria ESG (comparação, consolidação diária, rastreabilidade e o consumo
// hora a hora) no mesmo formato para a tela, o CSV e a planilha do Excel. Números ficam como número;
// o CSV converte para vírgula decimal (pt-BR) na hora de gravar.
import type { Comparacao, ConsolidadoAgua, EdificioComparado, Fechamentos, Indicadores } from './tipos';
import type { Aba, Valor } from './xlsx';
import { dataHoraBrt, fAuto, fDec } from './formato';
import { nomeMedicao } from './medicoes';

// Arredonda por algarismos significativos (no mínimo 6): os valores da bancada são muito pequenos em
// kWh e m³ (ex.: 0,000067 kWh/ocupante) e não podem virar 0 no arquivo. casas é o mínimo de decimais.
const arred = (v: number | null | undefined, casas: number) => {
  if (v === null || v === undefined || !Number.isFinite(v)) return null;
  if (v === 0) return 0;
  const porCasas = Math.round(v * 10 ** casas) / 10 ** casas;
  return Math.abs(v) >= 1 ? porCasas : Number(v.toPrecision(6));
};
const pct = (v: number | null | undefined) => (v === null || v === undefined ? null : arred(v * 100, 1));
const dia = (iso: string) => dataHoraBrt(iso).slice(0, 10);

/** Valores pequenos da bancada com 2 algarismos significativos; os demais como no painel. */
export const fmt = (v: number | null | undefined) => (v === null || v === undefined ? '—' : Math.abs(v) > 0 && Math.abs(v) < 0.01 ? v.toLocaleString('pt-BR', { maximumSignificantDigits: 2 }) : fAuto(v));
export const fmtPct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : fDec(v * 100, 1) + '%');

/** Consolidação diária de uma série: média, maior dia e projeção anual (365 dias). */
export function consolidar(serie: number[] | null, inicioDosDias: string[]) {
  if (!serie?.length) return null;
  const total = serie.reduce((a, b) => a + b, 0);
  let k = 0;
  serie.forEach((v, i) => { if (v > serie[k]) k = i; });
  return { media: total / serie.length, maior: serie[k], diaMaior: inicioDosDias[k] ? dia(inicioDosDias[k]) : '', anual: (total * 365) / serie.length };
}

const statusTxt = (s?: string) => (s === 'STATUS_SENSOR_FAULT' ? 'Falha de sensor' : s ? 'Válida' : '');
/** Origem da hora da leitura (envio pelo cartão microSD): do relógio do dispositivo ou calculada pelo boot. */
export const ORIGEM_HORA: Record<string, string> = {
  dispositivo: 'Relógio do dispositivo (NTP)', reconstruida: 'Reconstruída pelo boot', estimada: 'Estimada (após corte de energia)',
  recepcao: 'Chegada à plataforma (provisória)', legado: 'Anterior à sincronização do cartão',
};

/** Indicadores ESG por edifício: intensidades, qualidade dos dados e o índice ponderado. */
export function abaIndicadores(c: Comparacao, eds: EdificioComparado[]): Aba {
  const comCarbono = !!c.metodologia.fatorEmissaoKgKwh;
  const colunas = [
    'Edifício', 'Área útil (m²)', 'Ocupantes', 'Período (dias)',
    'Energia (kWh)', 'EUI no período (kWh/m²)', 'EUI anualizada (kWh/m²·ano)', 'Energia por ocupante (kWh)',
    'Água (m³)', 'WUI no período (m³/m²)', 'WUI anualizada (m³/m²·ano)', 'Água por ocupante (L/dia)',
    ...(comCarbono ? ['Emissões escopo 2 (kg CO2e)'] : []),
    'Leituras de consumo', 'Leituras válidas (%)', 'Falhas de sensor (fora dos cálculos)', 'Dias com energia', 'Dias com água',
    'Nota energia (0-100)', 'Nota água (0-100)', 'Índice ponderado (0-100)', 'Posição', 'Observações',
  ];
  const linhas = eds.map((e) => [
    e.nome, e.areaM2, e.ocupantes, c.dias,
    arred(e.energiaKwh, 4), arred(e.intensidades.euiKwhM2, 6), arred(e.intensidades.euiAnualKwhM2, 4), arred(e.intensidades.kwhPorOcupante, 4),
    arred(e.aguaM3, 4), arred(e.intensidades.wuiM3M2, 6), arred(e.intensidades.wuiAnualM3M2, 4), arred(e.intensidades.litrosPorOcupanteDia, 2),
    ...(comCarbono ? [arred(e.emissoesKgCo2e, 3)] : []),
    e.leituras.total, pct(e.qualidade.validas), e.leituras.falhas, e.diasComDados.energia, e.diasComDados.agua,
    arred(e.notas?.energia, 1), arred(e.notas?.agua, 1), arred(e.indice, 1), e.posicao, e.motivos.join('; '),
  ] as Valor[]);
  return { nome: 'Indicadores ESG', colunas, linhas };
}

/** Consumo de cada dia do período por edifício (consolidação diária, só leituras válidas). */
export function abaDiaria(c: Comparacao, eds: EdificioComparado[]): Aba {
  const fator = c.metodologia.fatorEmissaoKgKwh;
  const colunas = ['Dia (início da janela, BRT)', 'Edifício', 'Energia (kWh)', 'Água (m³)', ...(fator ? ['Emissões escopo 2 (kg CO2e)'] : [])];
  const linhas: Valor[][] = [];
  c.inicioDosDias.forEach((ini, i) => {
    for (const e of eds) {
      const en = e.porDia.energia?.[i] ?? null, ag = e.porDia.agua?.[i] ?? null;
      linhas.push([dataHoraBrt(ini), e.nome, arred(en, 4), arred(ag, 4), ...(fator ? [en === null ? null : arred(en * fator, 3)] : [])]);
    }
  });
  return { nome: 'Consumo diário', colunas, linhas };
}

/** Fechamentos automáticos do consumo D-1 (00:05 BRT): um registro por dia e por edifício. */
export function abaFechamentos(f: Fechamentos): Aba {
  const colunas = ['Dia (BRT)', 'Edifício', 'Energia (kWh)', 'Água (m³)', 'Emissões escopo 2 (kg CO2e)', 'Custo energia (R$)', 'Custo água (R$)', 'Medidores', 'Energia completa', 'Água completa', 'Fechado em (BRT)'];
  const sim = (b: boolean) => (b ? 'Sim' : 'Não');
  const linhas = f.fechamentos.flatMap((d) => d.edificios.map((e) => [
    d.dia.split('-').reverse().join('/'), e.nome, arred(e.energiaKwh, 4), arred(e.aguaM3, 4), arred(e.emissaoKg, 3), arred(e.custoEnergia, 2), arred(e.custoAgua, 2),
    e.dispositivos, sim(e.completo.energia), sim(e.completo.agua), dataHoraBrt(d.fechadoEm),
  ] as Valor[]));
  return { nome: 'Fechamentos diários', colunas, linhas };
}

/** Rastreabilidade: cada número até o ativo, o dispositivo, o sensor e a última leitura. */
export function abaRastreabilidade(eds: EdificioComparado[]): Aba {
  const colunas = ['Edifício', 'Ativo (código)', 'Ativo', 'Dispositivo', 'Sensor', 'Medição', 'Última leitura', 'Unidade', 'Status da leitura', 'Recebida em (BRT)', 'Origem da hora', 'Consumo no período', 'Unidade do consumo', 'Dias com dados'];
  const linhas = eds.flatMap((e) => e.fontes.map((f) => [
    e.nome, f.ativo?.codigo ?? '', f.ativo?.nome ?? '', f.dispositivo, f.sensor ?? '', nomeMedicao(f.medicao),
    f.ultima ? arred(f.ultima.valor, 4) : null, f.ultima?.unidade ?? '', statusTxt(f.ultima?.status), f.ultima ? dataHoraBrt(f.ultima.em) : '', f.ultima ? ORIGEM_HORA[f.ultima.horaOrigem ?? 'dispositivo'] ?? f.ultima.horaOrigem : '',
    arred(f.consumo, 4), f.unidadeConsumo ?? '', f.diasComDados,
  ] as Valor[]));
  return { nome: 'Rastreabilidade', colunas, linhas };
}

/** Consumo hora a hora das últimas 24 h ou 48 h (indicadores do painel). */
export function abaHoraria(d: Indicadores, horas: 24 | 48, edificio: string): Aba {
  const n = (d.energia ?? d.agua)?.porHora.length ?? 0;
  const linhas: Valor[][] = [];
  if (n) {
    const horaAtual = Math.floor(new Date(d.atualizadoEm || Date.now()).getTime() / 3600000) * 3600000;
    const rotulo = (ms: number) => dataHoraBrt(ms).slice(0, -2) + '00';
    if (horas === 48) for (let i = 0; i < n; i++) linhas.push([rotulo(horaAtual - (2 * n - 1 - i) * 3600000), edificio, arred(d.energia?.porHora[i]?.anterior, 4), arred(d.agua?.porHora[i]?.anterior, 4)]);
    for (let i = 0; i < n; i++) linhas.push([rotulo(horaAtual - (n - 1 - i) * 3600000), edificio, arred(d.energia?.porHora[i]?.valor, 4), arred(d.agua?.porHora[i]?.valor, 4)]);
  }
  return { nome: 'Consumo por hora', colunas: ['Data e hora (início, BRT)', 'Edifício', 'Energia (kWh)', 'Água (m³)'], linhas };
}

/** Metodologia (vai na planilha do Excel, para o relatório ESG citar a régua usada). */
export function abaMetodologia(c: Comparacao | null, extras: Valor[][] = []): Aba {
  const m = c?.metodologia;
  const linhas: Valor[][] = [
    ['Gerado em (BRT)', dataHoraBrt(Date.now())],
    ['Fonte', 'Plataforma EcoFluxo: leituras do ESP32 da bancada (MQTT) gravadas no Supabase'],
    ['Período', c ? 'Últimos ' + c.dias + ' dias, em janelas de 24 h até ' + dataHoraBrt(c.atualizadoEm) : 'Consumo por hora das últimas 24 h ou 48 h'],
    ['Consumo', 'Diferença do acumulado de energia (Wh -> kWh) e de água (L -> m³) entre as fronteiras de cada janela; se o contador recomeçou do zero (queda para a metade ou menos), conta o valor novo; queda pequena conta como zero'],
    ['Leituras válidas (RN08)', 'Leituras marcadas como falha de sensor (STATUS_SENSOR_FAULT) ficam fora de todos os cálculos'],
    ['Normalização (RN05)', 'EUI = kWh / área útil (m²); WUI = m³ / área útil; por ocupante = consumo / ocupantes cadastrados; anualizada = período × 365 / dias'],
    ['Índice ponderado', 'Inspirado no desempenho operacional do LEED v4.1 O+M (Arc): energia ' + (m ? m.pontosLeed.energia : 33) + ' pontos (½ kWh/m², ½ kWh/ocupante) e água ' + (m ? m.pontosLeed.agua : 15) + ' pontos (L/ocupante·dia); pesos ' + (m ? fDec(m.pesos.energia * 100, 1) + '% e ' + fDec(m.pesos.agua * 100, 1) + '%' : '68,8% e 31,3%')],
    ['Nota de cada critério', '100 para a menor intensidade entre os edifícios elegíveis; os demais recebem melhor ÷ próprio × 100'],
    ['Elegibilidade', 'Área e ocupação cadastradas, energia e água medidas, ≥ ' + fDec((m?.metaQualidade ?? 0.95) * 100, 0) + '% de leituras válidas, ≥ ' + fDec((m?.metaQualidade ?? 0.95) * 100, 0) + '% dos dias com dados e ao menos dois edifícios elegíveis'],
    ['Fora do índice', 'Resíduos, transporte e experiência humana (não medidos pela plataforma; não são estimados)'],
    ['Emissões escopo 2', m?.fatorEmissaoKgKwh ? 'GHG Protocol, abordagem por localização: ' + m.fatorEmissaoKgKwh + ' kg CO2e/kWh (SIN)' : 'Não calculadas: fator de emissão do SIN indisponível'],
    ['Rastreabilidade', 'Cada consumo aponta o ativo, o dispositivo, o sensor e a última leitura de origem (aba Rastreabilidade)'],
    ['Origem da hora', 'Leituras reenviadas do cartão microSD sem relógio sincronizado têm a hora reconstruída pelo boot (erro menor que um ciclo) ou estimada após corte de energia; as demais usam o relógio do dispositivo (NTP)'],
  ];
  return { nome: 'Metodologia', subtitulo: 'Como cada número da planilha foi calculado', colunas: ['Item', 'Descrição'], linhas: [...linhas, ...extras] };
}

/* ===== Medidor de água por sensor (#218): YF-S201 invasivo ou TUF-2000M ultrassônico ===== */
const TIPO_SENSOR: Record<string, string> = { invasivo: 'Invasivo', ultrassonico: 'Ultrassônico (não invasivo)' };
const ORIGEM_AGUA: Record<string, string> = {
  banco: 'agregado no banco (todas as leituras do período)',
  backend: 'agregado no backend (todas as leituras do período)',
  amostra: 'agregado no backend com as 20.000 leituras mais recentes de cada medição (aplique a migração do sensor ultrassônico para o período completo)',
};
/** Unidade como aparece no arquivo (m3/h vira m³/h, 0-99 fica como escala). */
const un = (u: string | null) => (u === null ? '' : u.replace(/m3/g, 'm³'));
const subAgua = (c: ConsolidadoAgua) => 'Últimos ' + c.dias + ' dia' + (c.dias === 1 ? '' : 's') + ' até ' + dataHoraBrt(c.geradoEm) + ' · ' + ORIGEM_AGUA[c.origem];

/** Resumo por dispositivo e sensor: volume do período, vazão em L/min e qualidade do sinal. */
export function abaAguaSensores(c: ConsolidadoAgua): Aba {
  const colunas = ['Edifício', 'Dispositivo', 'Sensor', 'Tipo de sensor', 'Volume no período (m³)', 'Vazão média (L/min)', 'Vazão máxima (L/min)', 'Velocidade média (m/s)',
    'Qualidade média do sinal (0-99)', 'Leituras com sinal abaixo de 60 (%)', 'Leituras válidas', 'Leituras com falha', 'Leituras válidas (%)', 'Última leitura (BRT)'];
  const linhas = c.grupos.map((g) => {
    const m = (t: string) => g.medicoes.find((x) => x.medicao === t);
    const vz = m('vazao_instantanea'), vel = m('velocidade_fluxo');
    const validas = g.medicoes.reduce((a, x) => a + x.validas, 0), falhas = g.medicoes.reduce((a, x) => a + x.falhas, 0);
    const ultima = g.medicoes.map((x) => x.ultimaEm).filter(Boolean).sort().at(-1) ?? null;
    return [
      g.edificio ?? '', g.dispositivo, g.perfil?.nome ?? g.sensorId, g.perfil ? TIPO_SENSOR[g.perfil.tipo] : 'Não identificado',
      arred(g.volumeM3, 6), arred(vz?.mediaRef, 4), arred(vz?.maximoRef, 4), arred(vel?.media, 4),
      arred(g.qualidade?.media, 1), g.qualidade ? pct(g.qualidade.abaixoPct) : null,
      validas, falhas, validas + falhas ? pct(validas / (validas + falhas)) : null, ultima ? dataHoraBrt(ultima) : '',
    ] as Valor[];
  });
  return { nome: 'Água por sensor', subtitulo: subAgua(c), colunas, linhas };
}

/** Detalhe por medição: mínimo, média e máximo na unidade publicada e na de referência. */
export function abaAguaMedicoes(c: ConsolidadoAgua): Aba {
  const colunas = ['Edifício', 'Dispositivo', 'Sensor', 'Medição', 'Unidade publicada', 'Leituras válidas', 'Leituras com falha', 'Válidas (%)', 'Mínimo', 'Média', 'Máximo', 'Última leitura válida',
    'Unidade de referência', 'Mínimo (referência)', 'Média (referência)', 'Máximo (referência)', 'Primeira leitura (BRT)', 'Última leitura (BRT)'];
  const linhas = c.grupos.flatMap((g) => g.medicoes.map((x) => [
    g.edificio ?? '', g.dispositivo, g.perfil?.nome ?? g.sensorId, nomeMedicao(x.medicao), un(x.unidade), x.validas, x.falhas, pct(x.pctValidas),
    arred(x.minimo, 4), arred(x.media, 4), arred(x.maximo, 4), arred(x.ultimoValor, 4),
    un(x.unidadeRef), arred(x.minimoRef, 4), arred(x.mediaRef, 4), arred(x.maximoRef, 4),
    x.primeiraEm ? dataHoraBrt(x.primeiraEm) : '', x.ultimaEm ? dataHoraBrt(x.ultimaEm) : '',
  ] as Valor[]));
  return { nome: 'Água por medição', subtitulo: subAgua(c), colunas, linhas };
}

/** Linhas da metodologia sobre a água por sensor (entram na aba Metodologia quando exportadas). */
export const metodologiaAgua: Valor[][] = [
  ['Sensores de água', 'YF-S201: sensor de fluxo invasivo (turbina; vazão em L/min, volume em L contado pelo ESP32). TUF-2000M: medidor ultrassônico não invasivo (Modbus RTU; vazão em m³/h, velocidade do fluxo em m/s, qualidade do sinal de 0 a 99 e o totalizador do próprio medidor em m³)'],
  ['Identificação do sensor', 'A cada leitura: pelo sensor_id, pela escolha da gestão ou pelas medições e unidades da leitura; sem reconhecimento, a leitura não entra até a gestão informar o sensor'],
  ['Unidades de referência', 'Vazão em L/min (1 m³/h = 16,667 L/min) e volume em L/m³, para comparar os dois sensores e os limites de alerta (ABNT NBR 5626)'],
  ['Volume no período', 'Soma do volume de cada ciclo (volume_periodo) das leituras válidas; na troca de sensor, o salto entre o contador antigo e o novo não conta como consumo'],
  ['Qualidade do sinal (TUF-2000M)', 'A partir de 60 a medição é confiável (manual do fabricante); abaixo disso, conferir o acoplamento dos transdutores e o tubo cheio'],
];

/** Linhas para o CSV: número com vírgula decimal, sem separador de milhar. */
export const linhasCsv = (a: Aba): string[][] => [a.colunas, ...a.linhas.map((l) => l.map((v) => (typeof v === 'number' ? String(v).replace('.', ',') : v ?? '')))];
