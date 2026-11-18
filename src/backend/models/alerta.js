// Alertas operacionais (tabela alerts, RF08). Nesta etapa o backend só LÊ a tabela para o painel:
// a geração por limiar, o escalonamento e o reconhecimento entram na próxima sprint.

export const SEVERIDADE = { ATENCAO: 'Atenção', CRITICO: 'Crítico' };
export const STATUS_ALERTA = { PENDENTE: 'PENDENTE', CONFIRMADO: 'CONFIRMADO', RESOLVIDO: 'RESOLVIDO' };
// Abertos: ainda não resolvidos. Confirmado = reconhecido pelo técnico.
export const STATUS_ABERTOS = [STATUS_ALERTA.PENDENTE, STATUS_ALERTA.CONFIRMADO];

/** Nível exibido no painel a partir da severidade gravada. */
export const nivelDoAlerta = a => (a.severity === SEVERIDADE.CRITICO || a.escalated_to_critical ? 'critico' : 'atencao');
