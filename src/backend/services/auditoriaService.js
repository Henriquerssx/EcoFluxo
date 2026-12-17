// Trilha de auditoria de acessos (RNF06): login, falhas, saída, acesso negado e recuperação de senha
// vão para public.audit_logs (só o backend, com a chave de serviço, insere nessa tabela).
// A gravação não falha a resposta: se o banco falhar, o acesso continua e o erro vai para o log. Devolve
// a promessa da gravação, para quem precisa do evento já gravado (histórico da ficha) poder esperar.
import * as auditoriaRepo from '../repositories/auditoriaRepository.js';
import { bancoConfigurado } from '../repositories/banco.js';

/** Prazo legal mínimo de guarda de registros de acesso (Marco Civil da Internet, Art. 15 / RNF06-f). */
export const RETENCAO_AUDITORIA_DIAS = 180;
const INTERVALO_RETENCAO_MS = 24 * 3600000;

/**
 * @param {import('express').Request|null} req  null para eventos do próprio servidor (motor de alertas)
 * @param {{ usuarioId?: string|null, acao: string, resultado: string, detalhes?: object, rota?: string }} evento
 */
export function auditar(req, { usuarioId = null, acao, resultado, detalhes, rota }) {
  if (!bancoConfigurado()) return Promise.resolve();
  // Remove a query string da rota auditada para nunca gravar códigos OAuth (?code=..., ?state=...) nem tokens em audit_logs (RNF06).
  const caminhoLimpo = req ? String(req.originalUrl ?? req.url ?? '').split('?')[0] : '';
  const linha = {
    user_id: usuarioId,
    ip_address: req ? String(req.ip ?? req.socket?.remoteAddress ?? 'desconhecido').slice(0, 45) : 'servidor',
    user_agent: req ? String(req.headers['user-agent'] ?? '').slice(0, 300) || null : 'motor de alertas',
    route: (rota ?? (req ? req.method + ' ' + caminhoLimpo : 'motor de alertas')).slice(0, 200),
    action: acao,
    result: resultado,
    details: detalhes ?? null,
  };
  return auditoriaRepo.inserir(linha).then(({ error }) => {
    if (error) console.warn('[auditoria] não gravou ' + acao + ': ' + error.message);
  }, err => console.warn('[auditoria] ' + err.message));
}

/**
 * Expurga registros de public.audit_logs mais antigos que o prazo legal de retenção (padrão: 180 dias,
 * Marco Civil da Internet Art. 15 / RNF06-f). Recusa prazos inferiores a 180 dias.
 * @returns {Promise<number>} quantidade de registros removidos
 */
export async function expurgarLogsAntigos(dias = RETENCAO_AUDITORIA_DIAS, agora = Date.now()) {
  if (!Number.isInteger(dias) || dias < RETENCAO_AUDITORIA_DIAS) {
    throw new Error('Prazo mínimo de retenção de audit_logs é de ' + RETENCAO_AUDITORIA_DIAS + ' dias (Marco Civil, Art. 15).');
  }
  if (!bancoConfigurado()) return 0;
  const limiteIso = new Date(agora - dias * 86400000).toISOString();
  const { count, error } = await auditoriaRepo.expurgarAntesDe(limiteIso);
  if (error) {
    console.warn('[auditoria] falha no expurgo de retenção (' + dias + 'd): ' + error.message);
    return 0;
  }
  if (count) console.log('[auditoria] expurgo de retenção (' + dias + 'd): ' + count + ' registro(s) removido(s)');
  return count ?? 0;
}

/** Agenda a rotina diária de expurgo de audit_logs (> 180 dias) no ciclo de vida do servidor. */
export function iniciarRetencaoAuditoria(intervaloMs = INTERVALO_RETENCAO_MS) {
  const executar = () => expurgarLogsAntigos().catch(err => console.warn('[auditoria] ' + err.message));
  setTimeout(executar, 60000).unref();
  return setInterval(executar, intervaloMs).unref();
}
