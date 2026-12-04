// Camada de identificação dos sensores de água (SP04, #218). A caixa d'água pode ser medida por dois
// sensores bem diferentes:
//   - YF-S201: sensor de fluxo invasivo (turbina no cano, pulsos). Publica vazao_instantanea (L/min),
//     volume_periodo (L) e volume_acumulado (L), contado pelo próprio ESP32;
//   - TUF-2000M: medidor ultrassônico não invasivo (transdutores por fora do cano, Modbus RTU, #215).
//     Publica vazao_instantanea (m3/h, pode ser negativa: fluxo reverso ou ruído perto do zero),
//     velocidade_fluxo (m/s), qualidade_sinal (0-99), volume_periodo (m3) e volume_acumulado (m3, o
//     totalizador do medidor, que conta mesmo com o ESP32 desligado).
// Cada leitura de água passa por identificar(): primeiro pelo sensor_id (com apelidos), depois pela
// escolha que a gestão fez na plataforma para aquele dispositivo e, por último, pela assinatura da
// leitura (medição exclusiva de um perfil ou unidade nativa). Sem reconhecimento, a leitura é
// rejeitada (log) e a plataforma pergunta à gestão qual sensor está instalado.
// O tratamento segue o perfil: faixa física (RN08) e alertas comparam o valor na unidade de referência
// (vazão em L/min, volume em L), e a leitura é gravada como veio, com o sensor_id do perfil. Trocar o
// sensor do dispositivo não exige ajuste: cada leitura é identificada de novo.

/** Medições de fluxo de água tratadas por esta camada (o sensor de vazamento é outro, sem perfil). */
export const MEDICOES_FLUXO = ['vazao_instantanea', 'velocidade_fluxo', 'qualidade_sinal', 'volume_periodo', 'volume_acumulado'];

// Unidade de referência de cada medição e fatores de conversão das unidades aceitas.
const LMIN_POR_M3H = 1000 / 60;
const GALAO_L = 3.785411784;
const CONVERSOES = {
  vazao_instantanea: { ref: 'L/min', fatores: { 'l/min': 1, 'l/s': 60, 'l/h': 1 / 60, 'm3/h': LMIN_POR_M3H, 'gal/min': GALAO_L } },
  volume_periodo: { ref: 'L', fatores: { l: 1, m3: 1000, gal: GALAO_L } },
  volume_acumulado: { ref: 'L', fatores: { l: 1, m3: 1000, gal: GALAO_L } },
  velocidade_fluxo: { ref: 'm/s', fatores: { 'm/s': 1 } },
  qualidade_sinal: { ref: '0-99', fatores: { '0-99': 1, '%': 1 } },
};

/** Unidade escrita de jeitos diferentes ('m³/h', 'M3/H', 'L/MIN') na forma usada nas tabelas acima. */
export const normalizarUnidade = u => String(u ?? '').trim().toLowerCase().replace(/³/g, '3').replace(/\s+/g, '');

/** Valor na unidade de referência da medição; null se a unidade não for aceita. */
export function paraReferencia(tipo, valor, unidade) {
  const c = CONVERSOES[tipo];
  const f = c?.fatores[normalizarUnidade(unidade)];
  return f === undefined || !Number.isFinite(Number(valor)) ? null : Number(valor) * f;
}
export const unidadeDeReferencia = tipo => CONVERSOES[tipo]?.ref ?? null;

/**
 * Perfis dos sensores de água. `medicoes`: unidade nativa de cada medição publicada. `faixas`: faixa
 * física plausível na unidade de referência (null = sem limite), usada quando a gestão não cadastrou
 * outra (asset_thresholds.min/max_physical_limit).
 */
export const PERFIS = {
  'YF-S201': {
    id: 'YF-S201',
    nome: 'YF-S201',
    tipo: 'invasivo',
    titulo: 'Sensor de fluxo invasivo',
    descricao: 'Turbina instalada dentro do cano; o ESP32 conta os pulsos (vazão em L/min, volume em L).',
    medicoes: { vazao_instantanea: 'L/min', volume_periodo: 'L', volume_acumulado: 'L' },
    // Faixa de operação de 1 a 30 L/min (datasheet), com folga até 60.
    faixas: { vazao_instantanea: [0, 60], volume_periodo: [0, null], volume_acumulado: [0, null] },
    acumuladoNoMedidor: false,
  },
  'TUF-2000M': {
    id: 'TUF-2000M',
    nome: 'TUF-2000M',
    tipo: 'ultrassonico',
    titulo: 'Medidor ultrassônico não invasivo',
    descricao: 'Transdutores presos por fora do cano, lidos por Modbus RTU a cada segundo: vazão (m³/h), velocidade do fluxo e qualidade do sinal; o volume é a soma da vazão no tempo, feita pelo ESP32.',
    medicoes: { vazao_instantanea: 'm3/h', velocidade_fluxo: 'm/s', qualidade_sinal: '0-99', volume_periodo: 'm3', volume_acumulado: 'm3' },
    // Vazão nos dois sentidos (negativa = fluxo reverso): até 60 m³/h (1.000 L/min), o que cobre
    // tubulação predial até DN50 a 8 m/s. Velocidade máxima do medidor: ±32 m/s.
    faixas: {
      vazao_instantanea: [-1000, 1000], velocidade_fluxo: [-32, 32], qualidade_sinal: [0, 99],
      volume_periodo: [0, null], volume_acumulado: [0, null],
    },
    // Volume pela soma da vazão no ESP32 (03/12), não pelo totalizador do medidor: na bancada o
    // totalizador saiu 5 a 10 vezes o volume real, conforme o multiplicador configurado no medidor.
    acumuladoNoMedidor: false,
    // Manual do TUF-2000M: qualidade do sinal (Q) a partir de 60 dá medição confiável.
    qualidadeMinima: 60,
  },
};
export const IDS_PERFIS = Object.keys(PERFIS);

// Apelidos do sensor_id (sem hífen, espaço ou sublinhado, em maiúsculas) para o perfil.
const APELIDOS = new Map([
  ['YFS201', 'YF-S201'], ['YF201', 'YF-S201'],
  ['TUF2000M', 'TUF-2000M'], ['TUF2000', 'TUF-2000M'], ['TUF2000MODBUS', 'TUF-2000M'],
]);
const compacto = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Perfil pelo sensor_id publicado (aceita 'TUF-2000M', 'tuf2000m', 'YF_S201'...); null se não conhecer. */
export const perfilPeloSensorId = sensorId => PERFIS[APELIDOS.get(compacto(sensorId))] ?? null;

/** Chave da escolha da gestão: o sensor_id que o dispositivo publica, como ele chega. */
export const chaveEscolha = (dispositivoId, sensorId) => dispositivoId + '|' + compacto(sensorId);

/** A leitura cabe no perfil? (medição publicada por ele e unidade conversível). */
function conferirNoPerfil(perfil, tipo, unidade) {
  if (!(tipo in perfil.medicoes)) return 'o ' + perfil.nome + ' não mede ' + tipo;
  if (paraReferencia(tipo, 1, unidade) === null) return 'unidade "' + unidade + '" não aceita para ' + tipo + ' no ' + perfil.nome;
  return null;
}

/**
 * Identifica o sensor de uma leitura de água.
 * @param {{ sensor_id: string, tipo_medicao: string, unidade: string }} leitura
 * @param {string|null} [escolha]  perfil escolhido pela gestão para este dispositivo e sensor_id
 * @returns {{ ok: true, perfil: object|null, por: 'sensor_id'|'usuario'|'assinatura'|null }
 *         | { ok: false, motivo: string, perguntar: boolean }}
 *   perfil null: a medição não é de fluxo de água (segue o fluxo normal da ingestão).
 *   perguntar: o sensor não foi reconhecido e a gestão pode dizer qual é.
 */
export function identificar({ sensor_id, tipo_medicao, unidade }, escolha = null) {
  if (!MEDICOES_FLUXO.includes(tipo_medicao)) return { ok: true, perfil: null, por: null };
  const pelo = (perfil, por) => {
    const erro = conferirNoPerfil(perfil, tipo_medicao, unidade);
    return erro ? { ok: false, motivo: erro, perguntar: false } : { ok: true, perfil, por };
  };
  const conhecido = perfilPeloSensorId(sensor_id);
  if (conhecido) return pelo(conhecido, 'sensor_id');
  if (escolha && PERFIS[escolha]) return pelo(PERFIS[escolha], 'usuario');
  // Assinatura: perfis que publicam esta medição nesta unidade nativa; medição exclusiva decide sozinha.
  const un = normalizarUnidade(unidade);
  const publicam = Object.values(PERFIS).filter(p => tipo_medicao in p.medicoes);
  const candidatos = publicam.length === 1 && paraReferencia(tipo_medicao, 1, unidade) !== null
    ? publicam
    : publicam.filter(p => normalizarUnidade(p.medicoes[tipo_medicao]) === un);
  if (candidatos.length === 1) return { ok: true, perfil: candidatos[0], por: 'assinatura' };
  // Só pergunta à gestão se algum perfil aceitar esta medição nesta unidade: senão a resposta não muda
  // nada (a leitura seria rejeitada de novo) e é payload inválido.
  if (paraReferencia(tipo_medicao, 1, unidade) === null) {
    return { ok: false, perguntar: false, motivo: 'unidade "' + unidade + '" não aceita para ' + tipo_medicao + ' em nenhum sensor de água' };
  }
  return {
    ok: false, perguntar: true,
    motivo: 'sensor "' + sensor_id + '" não reconhecido para ' + tipo_medicao + ' em ' + unidade
      + (candidatos.length > 1 ? ' (mais de um perfil possível)' : ' (nenhum perfil com essa assinatura)'),
  };
}

/** Faixa física padrão do perfil para a medição, na unidade de referência; null se não houver. */
export const faixaDoPerfil = (perfil, tipo) => perfil?.faixas?.[tipo] ?? null;

/**
 * Valor e unidade para os alertas: as medições de fluxo são comparadas na unidade de referência (os
 * limiares da vazão são em L/min, ABNT NBR 5626), as demais seguem como vieram.
 */
export function valorParaAlerta(tipo, valor, unidade) {
  if (!MEDICOES_FLUXO.includes(tipo)) return { valor: Number(valor), unidade };
  const v = paraReferencia(tipo, valor, unidade);
  return v === null ? { valor: Number(valor), unidade } : { valor: v, unidade: unidadeDeReferencia(tipo) };
}

/**
 * Maior volume (m³) que o sensor consegue medir num intervalo: a vazão máxima do perfil × a duração.
 * Um salto do acumulado acima disso não é consumo (totalizador lido pela primeira vez, zerado ou trocado):
 * o cálculo do consumo trata como reinício. null: sensor sem perfil (sem limite).
 */
export function saltoMaximoM3(sensorId, duracaoMs) {
  const max = perfilPeloSensorId(sensorId)?.faixas?.vazao_instantanea?.[1];
  return max === undefined || max === null || !(duracaoMs > 0) ? null : (max * duracaoMs) / 60000 / 1000;
}

/**
 * Limite de consumo de cada intervalo do acumulado de água (para consumoPorIntervalo), a partir das
 * leituras usadas nas fronteiras: vazão máxima do perfil × o tempo entre as duas leituras comparadas
 * (não o tamanho da janela: com o ESP32 desligado 12 h, o totalizador do TUF-2000M soma as 12 h numa
 * leitura só). Leituras inválidas já foram excluídas da consulta; 0 com STATUS_NORMAL é uma base
 * válida. Sem leitura de base, `a` é null e o consumo continua desconhecido.
 * @param {({ valor: any, recorded_at: string, sensor_id?: string }|null)[]} lidos  n + 1 leituras
 * @param {Date[]} fronteiras  n + 1 instantes
 * @returns {(number|null)[]} n limites em m³ (null = sem limite)
 */
export function maximosDoAcumulado(lidos, fronteiras) {
  return fronteiras.slice(0, -1).map((f, i) => {
    const a = lidos[i], b = lidos[i + 1];
    const perfil = perfilPeloSensorId(b?.sensor_id);
    if (!perfil || !b) return null;
    const de = a ? Date.parse(a.recorded_at) : f.getTime();
    return saltoMaximoM3(b.sensor_id, Math.max(Date.parse(b.recorded_at) - de, fronteiras[i + 1].getTime() - f.getTime()));
  });
}

/** Resumo público do perfil (telas e API). */
export const resumoPerfil = p => (p ? { id: p.id, nome: p.nome, tipo: p.tipo, titulo: p.titulo, descricao: p.descricao, medicoes: Object.keys(p.medicoes), acumuladoNoMedidor: p.acumuladoNoMedidor, qualidadeMinima: p.qualidadeMinima ?? null } : null);
