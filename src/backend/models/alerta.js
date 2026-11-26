// Alertas operacionais (tabela alerts, RF08). PENDENTE = aberto; CONFIRMADO = em atendimento pelo
// técnico; RESOLVIDO = correção registrada (com a OS da JLL em technical_notes).

export const SEVERIDADE = { ATENCAO: 'Atenção', CRITICO: 'Crítico' };
export const STATUS_ALERTA = { PENDENTE: 'PENDENTE', CONFIRMADO: 'CONFIRMADO', RESOLVIDO: 'RESOLVIDO' };
// Abertos: ainda não resolvidos. Confirmado = reconhecido pelo técnico.
export const STATUS_ABERTOS = [STATUS_ALERTA.PENDENTE, STATUS_ALERTA.CONFIRMADO];

/** Nível exibido no painel a partir da severidade gravada. */
export const nivelDoAlerta = a => (a.severity === SEVERIDADE.CRITICO || a.escalated_to_critical ? 'critico' : 'atencao');
