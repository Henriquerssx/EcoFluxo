// Relógio da plataforma: contas de tempo que dependem de um instante do servidor (como o contador do
// escalonamento do alerta) usam o horário do servidor, e não o relógio do aparelho, que pode estar
// adiantado ou atrasado. Cada resposta da API com "atualizadoEm" ajusta a diferença; entre uma resposta
// e outra, o tempo corre pelo relógio do aparelho com essa correção. Resposta servida pelo cache offline
// (PWA) não ajusta: o "atualizadoEm" dela é antigo.

let desvioMs = 0;

/** Registra o horário do servidor de uma resposta recém-chegada (ISO). Valor inválido é ignorado. */
export function ajustarRelogio(servidorIso: unknown) {
  const t = typeof servidorIso === 'string' ? Date.parse(servidorIso) : NaN;
  if (Number.isFinite(t)) desvioMs = t - Date.now();
}

/** Agora, no horário do servidor (ms). */
export const agoraServidor = () => Date.now() + desvioMs;
