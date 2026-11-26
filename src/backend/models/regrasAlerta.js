// Regras de alerta (RF08), sem banco nem rede.
// O limiar de cada medição vem do cadastro do coordenador (tabela asset_thresholds, RNF07). Sem
// cadastro para aquele tipo de ativo, valem os limiares padrão abaixo, tirados de normas e de
// referências de mercado. Só leituras válidas (STATUS_NORMAL) geram alerta: falha de sensor não é
// anomalia do equipamento (RF06, CS04).
import { grupoDoAtivo } from './consolidacao.js';

/** Categorias de alerta: nome e ícone exibidos no painel e no celular. */
export const CATEGORIAS = {
  temperatura: 'Temperatura',
  umidade: 'Umidade',
  energia: 'Energia elétrica',
  agua: 'Consumo de água',
  vazamento: 'Vazamento',
  vibracao: 'Vibração',
  comunicacao: 'Comunicação',
};

const CATEGORIA_DA_MEDICAO = {
  temperatura_ambiente: 'temperatura',
  umidade_relativa: 'umidade',
  corrente_rms: 'energia',
  tensao_rms: 'energia',
  potencia_ativa: 'energia',
  vazao_instantanea: 'agua',
  vazamento_detectado: 'vazamento',
  vibracao_rms: 'vibracao',
  comunicacao: 'comunicacao',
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
  // ANEEL PRODIST Módulo 8, rede de 127 V: adequada de 117 V a 133 V; crítica abaixo de 110 V ou acima de 135 V.
  { grupo: 'energia', tipo: 'tensao_rms', unidade: 'V', sentido: 'acima', atencao: 133, critico: 135, fonte: 'ANEEL PRODIST Módulo 8 (127 V)' },
  { grupo: 'energia', tipo: 'tensao_rms', unidade: 'V', sentido: 'abaixo', atencao: 117, critico: 110, fonte: 'ANEEL PRODIST Módulo 8 (127 V)' },
  // ABNT NBR 5626: vazão de projeto de torneira de 9 L/min a 15 L/min; acima disso, consumo alto.
  { grupo: 'agua', tipo: 'vazao_instantanea', unidade: 'L/min', sentido: 'acima', atencao: 12, critico: 20, fonte: 'ABNT NBR 5626 (torneiras de 9 a 15 L/min)' },
  // Água no piso é sempre crítico.
  { grupo: 'agua', tipo: 'vazamento_detectado', unidade: 'bool', sentido: 'acima', atencao: null, critico: 1, fonte: 'Sensor de nível no piso' },
];

const num = v => (v === null || v === undefined || v === '' ? null : Number(v));

/**
 * Limiares que valem para uma medição de um ativo: o cadastro do coordenador (asset_thresholds),
 * primeiro do mesmo local e depois o geral do tipo de ativo; sem cadastro, os padrões.
 * @returns {{ sentido: 'acima'|'abaixo', atencao: number|null, critico: number|null, ackMin: number, supressaoMin: number, fonte: string }[]}
 */
export function limiaresPara(ativo, tipo, cadastrados = []) {
  const doTipo = cadastrados.filter(l => l.tipo_medicao === tipo && l.asset_type === ativo?.asset_type);
  const escolhido = doTipo.find(l => l.location_id === ativo?.location_id) ?? doTipo.find(l => !l.location_id);
  if (escolhido) {
    return [{
      sentido: 'acima', atencao: num(escolhido.attention_threshold), critico: num(escolhido.critical_threshold),
      ackMin: escolhido.ack_timeout_minutes ?? 30, supressaoMin: escolhido.hysteresis_minutes ?? 60, fonte: 'Cadastro da gestão de facilities',
    }];
  }
  const grupo = grupoDoAtivo(ativo);
  return LIMIARES_PADRAO.filter(l => l.grupo === grupo && l.tipo === tipo).map(l => ({ ...l, ackMin: 30, supressaoMin: 60 }));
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
  corrente_rms: 'Corrente', potencia_ativa: 'Potência', tensao_rms: 'Tensão', vazao_instantanea: 'Vazão de água',
};
const UNIDADE = { C: '°C', bool: '' };
const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const duracao = m => (m >= 60 ? Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') + ' min' : Math.round(m) + ' min');

/** Título e mensagem do alerta, em linguagem de cliente. */
export function textoDoAlerta(tipo, valor, unidade, resultado, ativo) {
  const nomeAtivo = ativo?.name ?? 'ativo';
  if (tipo === 'vazamento_detectado') return { titulo: 'Vazamento detectado', mensagem: 'O sensor de nível detectou água no piso junto à ' + nomeAtivo.toLowerCase() + '.' };
  if (tipo === 'comunicacao') return { titulo: 'Bancada sem comunicação', mensagem: 'Nenhuma leitura há ' + duracao(valor) + '. Verifique a alimentação e o Wi-Fi da bancada.' };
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
  };
  return {
    titulo: (titulos[tipo] ?? (NOME[tipo] ?? tipo) + ' fora da faixa').slice(0, 150),
    mensagem: (NOME[tipo] ?? tipo) + ' em ' + lido + ', ' + (abaixo ? 'abaixo' : 'acima') + ' do limite de ' + limite + ' (' + resultado.limiar.fonte + ').',
  };
}

/**
 * Supressão (RF08): não cria outro alerta da mesma anomalia enquanto houver um aberto para o mesmo
 * ativo e grandeza, nem antes de passar a janela desde o último.
 */
export function deveSuprimir(ultimo, agoraMs, supressaoMin = 60) {
  if (!ultimo) return false;
  if (ultimo.status !== 'RESOLVIDO') return true;
  const ref = new Date(ultimo.resolved_at ?? ultimo.created_at).getTime();
  return agoraMs - ref < supressaoMin * 60000;
}

/** Escalonamento (RF08): pendente há mais do prazo de confirmação passa a Crítico. */
export const precisaEscalonar = (alerta, agoraMs, ackMin = 30) =>
  alerta.status === 'PENDENTE' && !alerta.escalated_to_critical && agoraMs - new Date(alerta.created_at).getTime() >= ackMin * 60000;

/** Nota técnica gravada em alerts.technical_notes: número da OS da JLL e a correção (RF09, RN02). */
export const notaTecnica = (os, descricao) => 'OS JLL: ' + os.trim() + '\n' + descricao.trim();
export function lerNotaTecnica(texto) {
  const m = /^OS JLL: ([^\n]+)\n([\s\S]*)$/.exec(texto ?? '');
  return m ? { os: m[1], descricao: m[2] } : texto ? { os: null, descricao: texto } : null;
}
