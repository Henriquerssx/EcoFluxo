// Alertas operacionais (tabela alerts, RF08). PENDENTE = aberto; CONFIRMADO = em atendimento pelo
// técnico; RESOLVIDO = correção registrada (com a OS da JLL em technical_notes).

export const SEVERIDADE = { ATENCAO: 'Atenção', CRITICO: 'Crítico' };
export const STATUS_ALERTA = { PENDENTE: 'PENDENTE', CONFIRMADO: 'CONFIRMADO', RESOLVIDO: 'RESOLVIDO' };
// Abertos: ainda não resolvidos. Confirmado = reconhecido pelo técnico.
export const STATUS_ABERTOS = [STATUS_ALERTA.PENDENTE, STATUS_ALERTA.CONFIRMADO];

/** Nível exibido no painel a partir da severidade gravada. */
export const nivelDoAlerta = a => (a.severity === SEVERIDADE.CRITICO || a.escalated_to_critical ? 'critico' : 'atencao');

/** Leitura do disparo, ou null (aviso da gestão não vem de leitura). */
export const leituraDoAlerta = a => (a.tipo_medicao === 'aviso' || a.measured_value === null || a.measured_value === undefined
  ? null : { valor: Number(a.measured_value), unidade: a.unidade });

/**
 * Alerta ou aviso. Alertas são falhas ou anomalias que pedem ação (leitura fora do limite); avisos são
 * informativos: dispositivo sem comunicação e avisos escritos pela gestão.
 */
// cartao_sd: falha do cartão microSD do ESP32 ({base}/evento/sd, services/cartaoSdService.js).
export const TIPOS_AVISO = ['comunicacao', 'aviso', 'cartao_sd', 'falha_sensor'];
export const tipoDoAlerta = tipoMedicao => (TIPOS_AVISO.includes(tipoMedicao) ? 'aviso' : 'alerta');

/**
 * Ordem de atendimento: Crítico antes de Atenção; na mesma severidade, falhas antes de avisos, depois
 * HVAC/climatização (RN03) e os demais ativos Tier 1 (RNF02). Itens já resumidos (nivel, tipo, hvac, tier1).
 */
export const prioridade = (x, y) =>
  (x.nivel === 'critico' ? 0 : 1) - (y.nivel === 'critico' ? 0 : 1)
  || (x.tipo === 'aviso' ? 1 : 0) - (y.tipo === 'aviso' ? 1 : 0)
  || (y.hvac ? 1 : 0) - (x.hvac ? 1 : 0)
  || (y.tier1 ? 1 : 0) - (x.tier1 ? 1 : 0);
