// Trilha de auditoria de acessos (RNF06): login, falhas, saída, acesso negado e recuperação de senha
// vão para public.audit_logs (só o backend, com a chave de serviço, insere nessa tabela).
// A gravação não falha a resposta: se o banco falhar, o acesso continua e o erro vai para o log. Devolve
// a promessa da gravação, para quem precisa do evento já gravado (histórico da ficha) poder esperar.
import { supabase } from '../database/supabase.js';

/**
 * @param {import('express').Request|null} req  null para eventos do próprio servidor (motor de alertas)
 * @param {{ usuarioId?: string|null, acao: string, resultado: string, detalhes?: object, rota?: string }} evento
 */
export function auditar(req, { usuarioId = null, acao, resultado, detalhes, rota }) {
  if (!supabase) return Promise.resolve();
  const linha = {
    user_id: usuarioId,
    ip_address: req ? String(req.ip ?? req.socket?.remoteAddress ?? 'desconhecido').slice(0, 45) : 'servidor',
    user_agent: req ? String(req.headers['user-agent'] ?? '').slice(0, 300) || null : 'motor de alertas',
    route: (rota ?? (req ? req.method + ' ' + (req.originalUrl ?? req.url ?? '') : 'motor de alertas')).slice(0, 200),
    action: acao,
    result: resultado,
    details: detalhes ?? null,
  };
  return supabase.from('audit_logs').insert(linha).then(({ error }) => {
    if (error) console.warn('[auditoria] não gravou ' + acao + ': ' + error.message);
  }, err => console.warn('[auditoria] ' + err.message));
}
