// Regras de alerta (RF08), sem banco nem rede.
// O limiar de cada medição vem do cadastro do coordenador (tabela asset_thresholds, RNF07). Sem
// cadastro para aquele tipo de ativo, valem os limiares padrão abaixo, tirados de normas e de
// referências de mercado. Só leituras válidas (STATUS_NORMAL) geram alerta: falha de sensor não é
// anomalia do equipamento (RF06, CS04).
import { grupoDoAtivo } from './consolidacao.js';
import { TIPOS_AVISO } from './alerta.js';

/** Categorias de alerta: nome e ícone exibidos no painel e no celular. */
export const CATEGORIAS = {
  temperatura: 'Temperatura',
  umidade: 'Umidade',
  energia: 'Energia elétrica',
  agua: 'Consumo de água',
  vazamento: 'Vazamento',
  vibracao: 'Vibração',
  comunicacao: 'Comunicação',
  sensor: 'Falha de sensor',
  aviso: 'Aviso da gestão',
  presenca: 'Presença de pessoas',
};

const CATEGORIA_DA_MEDICAO = {
  temperatura_ambiente: 'temperatura',
  umidade_relativa: 'umidade',
  corrente_rms: 'energia',
  tensao_rms: 'energia',
  potencia_ativa: 'energia',
  vazao_instantanea: 'agua',
  horas_sem_fluxo: 'agua',     // hidrômetro parado (CT36)
  vazamento_detectado: 'vazamento',
  vibracao_rms: 'vibracao',
  comunicacao: 'comunicacao',
  cartao_sd: 'comunicacao',   // saúde do dispositivo, como a falta de comunicação
  falha_sensor: 'sensor',      // sensor desconectado ou com defeito (dispositivo segue comunicando)
  aviso: 'aviso',
  passagens: 'presenca',
};
export const categoriaDa = tipo => CATEGORIA_DA_MEDICAO[tipo] ?? 'energia';

/**
 * Limiares padrão por grupo de ativo (models/consolidacao.js). acima: alerta quando o valor passa do
 * limiar; abaixo: quando fica abaixo. Atenção e crítico seguem RF08 (dois níveis).
 */
export const LIMIARES_PADRAO = [
  // ABNT NBR 16401-2: conforto térmico de verão entre 22,5 °C e 26 °C.
  { grupo: 'climatizacao', tipo: 'temperatura_ambiente', unidade: 'C', sentido: 'acima', atencao: 27, critico: 30, fonte: 'ABNT NBR 16401-2 (conforto de 22,5 °C a 26 °C)' },
  // ABNT NBR 16401-2: umidade relativa de conforto entre 35% e 65%; acima de 70% há risco de fungos.
  { grupo: 'climatizacao', tipo: 'umidade_relativa', unidade: '%', sentido: 'acima', atencao: 65, critico: 75, fonte: 'ABNT NBR 16401-2 (umidade de 35% a 65%)' },
  // Referência de mercado para motores e compressores de pequeno porte (aceleração RMS da carcaça).
  { grupo: 'climatizacao', tipo: 'vibracao_rms', unidade: 'g', sentido: 'acima', atencao: 0.5, critico: 1, fonte: 'Referência de mercado para motores pequenos (ISO 10816 como base)' },
  // Circuito de tomada de 20 A (ABNT NBR 5410): atenção a 80% da capacidade.
  { grupo: 'energia', tipo: 'corrente_rms', unidade: 'A', sentido: 'acima', atencao: 16, critico: 20, fonte: 'ABNT NBR 5410 (circuito de 20 A, atenção a 80%)' },
  { grupo: 'energia', tipo: 'potencia_ativa', unidade: 'W', sentido: 'acima', atencao: 2000, critico: 2400, fonte: 'Circuito de 20 A em 127 V (cerca de 2.540 W)' },
  // ANEEL PRODIST Módulo 8, rede de 127 V: adequada de 117 V a 133 V. A plataforma avisa já no limite
  // da faixa (Atenção a partir de 133 V ou abaixo de 117 V) e marca Crítico a partir de 135 V ou abaixo de 110 V.
  { grupo: 'energia', tipo: 'tensao_rms', unidade: 'V', sentido: 'acima', atencao: 133, critico: 135, fonte: 'ANEEL PRODIST Módulo 8 (127 V)' },
  { grupo: 'energia', tipo: 'tensao_rms', unidade: 'V', sentido: 'abaixo', atencao: 117, critico: 110, fonte: 'ANEEL PRODIST Módulo 8 (127 V)' },
  // ABNT NBR 5626: vazão de projeto de torneira de 9 L/min a 15 L/min; acima disso, consumo alto.
  { grupo: 'agua', tipo: 'vazao_instantanea', unidade: 'L/min', sentido: 'acima', atencao: 12, critico: 20, fonte: 'ABNT NBR 5626 (torneiras de 9 a 15 L/min)' },
  // Hidrômetro parado (CT36): o acumulado de água não muda há horas, com o dispositivo comunicando.
  // Num prédio comercial em uso sempre há consumo num dia (limpeza, copa, sanitários): 24 h sem registro
  // indica medidor travado, sensor desligado do cano (o YF-S201 sem pulsos lê 0, como fluxo zero) ou
  // registro fechado. Em prédio que fecha no fim de semana, a gestão sobe o limite em Limites de alerta.
  { grupo: 'agua', tipo: 'horas_sem_fluxo', unidade: 'h', sentido: 'acima', atencao: 24, critico: 72, fonte: 'Prédio comercial em uso: consumo diário de água (CT36)' },
  // Água no piso é sempre crítico.
  { grupo: 'agua', tipo: 'vazamento_detectado', unidade: 'bool', sentido: 'acima', atencao: null, critico: 1, fonte: 'Sensor de nível no piso' },
];

const num = v => (v === null || v === undefined || v === '' ? null : Number(v));
/** Minutos depois da resolução para a mesma medição voltar a gerar alerta (padrão). */
export const REARME_MIN = 2;

/**
 * Medições que a gestão pode configurar em cada grupo de ativo (tela Limites de alerta) e a unidade de
 * cada uma, igual à que o firmware publica. Acumulados e eixos da vibração ficam de fora: o alerta usa
 * a grandeza instantânea.
 */
export const CONFIGURAVEIS = {
  climatizacao: ['temperatura_ambiente', 'umidade_relativa', 'vibracao_rms'],
  energia: ['corrente_rms', 'tensao_rms', 'potencia_ativa'],
  agua: ['vazao_instantanea', 'horas_sem_fluxo', 'vazamento_detectado'],
  presenca: ['passagens'],
};
export const UNIDADE_DA_MEDICAO = {
  temperatura_ambiente: 'C', umidade_relativa: '%', vibracao_rms: 'g', corrente_rms: 'A', tensao_rms: 'V',
  potencia_ativa: 'W', vazao_instantanea: 'L/min', horas_sem_fluxo: 'h', vazamento_detectado: 'bool', passagens: 'un',
};

/**
 * Limites físicos plausíveis de cada medição (RN08), pela faixa de operação dos sensores da bancada:
 * AHT10 (-40 a 85 °C, 0 a 100 %), MPU-6050 (até 16 g), SCT-013-000 (até 100 A), ZMPT101B (rede de
 * 127/220 V, até 300 V), YF-S201 (1 a 30 L/min; 60 de folga) e sensor de nível (0 ou 1). Leitura
 * marcada como válida pelo firmware, mas fora dessa faixa, é espúria: vira STATUS_SENSOR_FAULT na
 * ingestão, vai para o log e fica fora dos alertas e dos totais. O cadastro da gestão
 * (asset_thresholds.min_physical_limit / max_physical_limit) vale no lugar do padrão.
 */
export const LIMITES_FISICOS = {
  temperatura_ambiente: [-40, 85], umidade_relativa: [0, 100],
  vibracao_rms: [0, 16], vibracao_rms_x: [0, 16], vibracao_rms_y: [0, 16], vibracao_rms_z: [0, 16],
  corrente_rms: [0, 100], tensao_rms: [0, 300], potencia_ativa: [0, 30000], energia_acumulada: [0, null],
  vazao_instantanea: [0, 60], volume_periodo: [0, null], volume_acumulado: [0, null], vazamento_detectado: [0, 1],
  // TUF-2000M (#218): velocidade nos dois sentidos até ±32 m/s e qualidade do sinal de 0 a 99. As faixas
  // da água por sensor ficam nos perfis (models/sensoresAgua.js), na unidade de referência.
  velocidade_fluxo: [-32, 32], qualidade_sinal: [0, 99],
  passagens: [0, 1000],
  horas_sem_fluxo: [0, 720],   // calculada pela plataforma (até 30 dias)
};

/**
 * Faixa física de uma medição no ativo: o cadastro (se houver) ou o padrão. [min, max], null = sem limite.
 * padrao: faixa do perfil do sensor (água), no lugar da tabela LIMITES_FISICOS.
 */
export function limiteFisicoPara(ativo, tipo, cadastrados = [], padrao = null) {
  const cad = cadastroDo(ativo, tipo, cadastrados);
  const [min, max] = padrao ?? LIMITES_FISICOS[tipo] ?? [null, null];
  return [num(cad?.min_physical_limit) ?? min, num(cad?.max_physical_limit) ?? max];
}

/** A leitura está fora da faixa física plausível? Valor não numérico também conta. */
export function leituraEspuria(valor, [min, max] = [null, null]) {
  const v = Number(valor);
  return !Number.isFinite(v) || (min !== null && v < min) || (max !== null && v > max);
}

/**
 * Sentido de uma linha de asset_thresholds. A tabela guarda um par atenção/crítico por medição; um
 * crítico menor que o de atenção quer dizer "abaixo do normal" (por exemplo, tensão baixa).
 */
export const sentidoDoCadastro = l => {
  const a = num(l?.attention_threshold), c = num(l?.critical_threshold);
  return a !== null && c !== null && c < a ? 'abaixo' : 'acima';
};

/** Linha de asset_thresholds que vale para o ativo: a do mesmo local e, sem ela, a geral do tipo. */
export function cadastroDo(ativo, tipo, cadastrados = []) {
  const doTipo = cadastrados.filter(l => l.tipo_medicao === tipo && l.asset_type === ativo?.asset_type);
  return doTipo.find(l => l.location_id === ativo?.location_id) ?? doTipo.find(l => !l.location_id) ?? null;
}

/**
 * Limiares que valem para uma medição de um ativo: o cadastro do coordenador (asset_thresholds),
 * primeiro do mesmo local e depois o geral do tipo de ativo; sem cadastro, os padrões. O cadastro
 * substitui só o padrão do mesmo sentido: com a tensão alta cadastrada, a tensão baixa continua
 * valendo pelo padrão (e vice-versa).
 * @returns {{ sentido: 'acima'|'abaixo', atencao: number|null, critico: number|null, ackMin: number, supressaoMin: number, fonte: string, origem: 'cadastro'|'padrao' }[]}
 */
export function limiaresPara(ativo, tipo, cadastrados = []) {
  const grupo = grupoDoAtivo(ativo);
  const padroes = LIMIARES_PADRAO.filter(l => l.grupo === grupo && l.tipo === tipo);
  const escolhido = cadastroDo(ativo, tipo, cadastrados);
  // Linha só com os limites físicos (RN08), sem atenção nem crítico: os limites de alerta seguem o padrão.
  if (escolhido && (num(escolhido.attention_threshold) !== null || num(escolhido.critical_threshold) !== null)) {
    const cad = {
      sentido: sentidoDoCadastro(escolhido), atencao: num(escolhido.attention_threshold), critico: num(escolhido.critical_threshold),
      ackMin: escolhido.ack_timeout_minutes ?? 30, supressaoMin: escolhido.hysteresis_minutes ?? REARME_MIN, fonte: 'Cadastro da gestão de facilities', origem: 'cadastro',
    };
    const outroLado = padroes.filter(l => l.sentido !== cad.sentido).map(l => ({ ...l, ackMin: cad.ackMin, supressaoMin: cad.supressaoMin, origem: 'padrao' }));
    return [cad, ...outroLado];
  }
  return padroes.map(l => ({ ...l, ackMin: 30, supressaoMin: REARME_MIN, origem: 'padrao' }));
}

/**
 * Confere uma faixa cadastrada pela gestão. Devolve a mensagem do erro, ou null se estiver certa.
 * Acima: atenção < crítico. Abaixo: atenção > crítico (e as duas são obrigatórias, para o sentido
 * ficar gravado na própria linha).
 */
export function erroDaFaixa({ sentido, atencao, critico }, tipo) {
  if (tipo === 'vazamento_detectado') return null;
  if (critico === null || critico === undefined) return 'Informe o limite crítico.';
  if (sentido === 'abaixo' && (atencao === null || atencao === undefined)) return 'Abaixo do normal, informe também o limite de atenção.';
  if (atencao === null || atencao === undefined) return null;
  if (sentido === 'acima' && !(atencao < critico)) return 'O limite de atenção precisa ser menor que o crítico.';
  if (sentido === 'abaixo' && !(atencao > critico)) return 'Abaixo do normal, o limite de atenção precisa ser maior que o crítico.';
  return null;
}

/** Severidade de um valor frente aos limiares: 'Crítico', 'Atenção' ou null (dentro da faixa). */
export function avaliar(valor, limiares) {
  const v = num(valor);
  if (v === null || Number.isNaN(v)) return null;
  let pior = null;
  for (const l of limiares) {
    const passou = x => x !== null && (l.sentido === 'abaixo' ? v < x : v >= x);
    if (passou(l.critico)) return { severidade: 'Crítico', limiar: l, valorLimite: l.critico };
    if (!pior && passou(l.atencao)) pior = { severidade: 'Atenção', limiar: l, valorLimite: l.atencao };
  }
  return pior;
}

const NOME = {
  temperatura_ambiente: 'Temperatura do ambiente', umidade_relativa: 'Umidade relativa', vibracao_rms: 'Vibração',
  corrente_rms: 'Corrente', potencia_ativa: 'Potência', tensao_rms: 'Tensão', vazao_instantanea: 'Vazão de água', passagens: 'Passagens de pessoas',
  horas_sem_fluxo: 'Hidrômetro sem registrar consumo',
};
const UNIDADE = { C: '°C', bool: '' };
const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const duracao = m => (m < 1 ? Math.max(1, Math.round(m * 60)) + ' s' : m >= 60 ? Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') + ' min' : Math.round(m) + ' min');

/** Título e mensagem do alerta, em linguagem de cliente. */
export function textoDoAlerta(tipo, valor, unidade, resultado, ativo) {
  const nomeAtivo = ativo?.name ?? 'ativo';
  if (tipo === 'vazamento_detectado') return { titulo: 'Vazamento detectado', mensagem: 'O sensor de nível detectou água no piso junto à ' + nomeAtivo.toLowerCase() + '.' };
  if (tipo === 'comunicacao') return { titulo: 'Bancada sem comunicação', mensagem: 'Nenhuma leitura há ' + duracao(valor) + '. Verifique a alimentação e o Wi-Fi da bancada.' };
  if (tipo === 'horas_sem_fluxo') {
    return {
      titulo: 'Hidrômetro parado na ' + nomeAtivo.toLowerCase(),
      mensagem: 'O hidrômetro não registra consumo de água há ' + duracao(valor * 60) + ' (limite de ' + fmt(resultado.valorLimite) + ' h), com o dispositivo comunicando normalmente. '
        + 'Pode ser medidor travado, sensor desligado do cano ou registro fechado: confira no local. Referência: ' + resultado.limiar.fonte + '.',
    };
  }
  const u = UNIDADE[unidade] ?? unidade;
  const limite = fmt(resultado.valorLimite) + (u ? ' ' + u : '');
  const lido = fmt(valor) + (u ? ' ' + u : '');
  const abaixo = resultado.limiar.sentido === 'abaixo';
  const titulos = {
    temperatura_ambiente: 'Temperatura alta no ' + nomeAtivo.toLowerCase(),
    umidade_relativa: 'Umidade alta no ambiente',
    vibracao_rms: 'Vibração elevada no ' + nomeAtivo.toLowerCase(),
    corrente_rms: 'Corrente elevada na ' + nomeAtivo.toLowerCase(),
    potencia_ativa: 'Potência acima do esperado',
    tensao_rms: abaixo ? 'Tensão abaixo do normal' : 'Tensão acima do normal',
    vazao_instantanea: 'Alto consumo de água',
    passagens: abaixo ? 'Pouco movimento de pessoas' : 'Movimento de pessoas acima do esperado',
  };
  return {
    titulo: (titulos[tipo] ?? (NOME[tipo] ?? tipo) + ' fora da faixa').slice(0, 150),
    mensagem: (NOME[tipo] ?? tipo) + ' em ' + lido + ', ' + (abaixo ? 'abaixo' : 'acima') + ' do limite de ' + limite + '. Referência: ' + resultado.limiar.fonte + '.',
  };
}

/**
 * Supressão (RF08): não cria outro alerta da mesma anomalia enquanto houver um aberto para o mesmo
 * ativo e grandeza. Depois de resolvido, espera só a janela de rearme (padrão: 2 min) antes de abrir
 * um novo: a correção foi feita, e uma nova leitura fora do limite é uma nova ocorrência.
 */
export function deveSuprimir(ultimo, agoraMs, supressaoMin = REARME_MIN) {
  if (!ultimo) return false;
  if (ultimo.status !== 'RESOLVIDO') return true;
  const ref = new Date(ultimo.resolved_at ?? ultimo.created_at).getTime();
  return agoraMs - ref < supressaoMin * 60000;
}

/** Prazo de confirmação do alerta, em minutos: o do limite cadastrado pela gestão ou, sem cadastro, 30. */
export const prazoConfirmacaoMin = (ativo, tipo, cadastrados = []) => (ativo && limiaresPara(ativo, tipo, cadastrados)[0]?.ackMin) || 30;

/**
 * Instante (ISO) em que o alerta sobe para Crítico e vai ao coordenador se ninguém confirmar (RF08), pela
 * mesma regra do motor (precisaEscalonar): só alerta (aviso não escala) de Atenção, aguardando
 * atendimento e ainda não escalonado. null nos outros casos: a tela não mostra contador.
 */
export function escalonaEm(alerta, ackMin = 30) {
  if (alerta.status !== 'PENDENTE' || alerta.escalated_to_critical || alerta.severity === 'Crítico' || TIPOS_AVISO.includes(alerta.tipo_medicao)) return null;
  const aberto = new Date(alerta.created_at).getTime();
  return Number.isFinite(aberto) ? new Date(aberto + ackMin * 60000).toISOString() : null;
}

/** Escalonamento (RF08): pendente há mais do prazo de confirmação passa a Crítico. */
export const precisaEscalonar = (alerta, agoraMs, ackMin = 30) =>
  alerta.status === 'PENDENTE' && !alerta.escalated_to_critical && alerta.severity !== 'Crítico' && agoraMs - new Date(alerta.created_at).getTime() >= ackMin * 60000;

/** Nota técnica gravada em alerts.technical_notes: número da OS da JLL e a correção (RF09, RN02). */
export const notaTecnica = (os, descricao) => 'OS JLL: ' + os.trim() + '\n' + descricao.trim();
export function lerNotaTecnica(texto) {
  const m = /^OS JLL: ([^\n]+)\n([\s\S]*)$/.exec(texto ?? '');
  return m ? { os: m[1], descricao: m[2] } : texto ? { os: null, descricao: texto } : null;
}
