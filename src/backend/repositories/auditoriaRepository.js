// Trilha de auditoria (tabela audit_logs, RNF06). Devolve o resultado do Supabase ({ data, error, count })
// sem lançar: quem chama decide a política (a gravação não derruba a resposta; a consulta de revogações
// é fail-closed). Sem banco configurado, quem chama confere bancoConfigurado() (repositories/banco.js).
import { supabase } from '../database/supabase.js';

/** Grava um evento de auditoria. */
export function inserir(linha) {
  return supabase.from('audit_logs').insert(linha);
}

/** Apaga os eventos anteriores a uma data (expurgo de retenção), com a contagem dos removidos. */
export function expurgarAntesDe(limiteIso) {
  return supabase.from('audit_logs')
    .delete({ count: 'exact' })
    .lt('created_at', limiteIso);
}

/**
 * Saídas, trocas de senha e tentativas de login desde uma data, do mais antigo para o mais novo
 * (remontam revogações e bloqueios quando o servidor reinicia).
 */
export function eventosDeAcessoDesde(desdeIso, limite) {
  return supabase.from('audit_logs')
    .select('user_id, action, result, details, created_at')
    .in('action', ['LOGOUT', 'PASSWORD_RESET', 'LOGIN'])
    .in('result', ['SUCCESS', 'INVALID_CREDENTIALS'])
    .gte('created_at', desdeIso)
    .order('created_at', { ascending: true }).limit(limite);
}

/** Saídas e trocas de senha de um usuário desde uma data, do mais novo para o mais antigo (revogações compartilhadas). */
export function revogacoesDoUsuario(usuarioId, desdeIso) {
  return supabase.from('audit_logs')
    .select('user_id, action, result, details, created_at')
    .eq('user_id', usuarioId)
    .in('action', ['LOGOUT', 'PASSWORD_RESET'])
    .eq('result', 'SUCCESS')
    .gte('created_at', desdeIso)
    .order('created_at', { ascending: false })
    .limit(500);
}

/** Trocas de senha concluídas desde uma data (links de redefinição já usados em outra instância). */
export function redefinicoesDesde(desdeIso) {
  return supabase.from('audit_logs')
    .select('action, result, details, created_at')
    .eq('action', 'PASSWORD_RESET')
    .eq('result', 'SUCCESS')
    .gte('created_at', desdeIso)
    .limit(500);
}
