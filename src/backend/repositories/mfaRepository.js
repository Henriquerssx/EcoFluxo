// Verificação em 2 etapas (tabela user_mfa e funções consumir_totp_mfa / consumir_backup_mfa, RF01 / RNF06).
// Devolve o resultado do Supabase ({ data, error }) sem lançar: as mensagens, os códigos HTTP e a
// política fail-closed ficam em services/mfaService.js, que confere o código do erro (ex.: tabela ausente).
import { exigirBanco, supabase } from '../database/supabase.js';

/** Configuração 2FA do usuário, só com as colunas pedidas (maybeSingle). */
export function buscar(userId, colunas) {
  return exigirBanco().from('user_mfa').select(colunas).eq('user_id', userId).maybeSingle();
}

/** 2FA ativo? Usa o cliente opcional: quem chama confere antes se o banco está configurado. */
export function buscarAtivo(userId) {
  return supabase.from('user_mfa').select('enabled').eq('user_id', userId).maybeSingle();
}

/** Grava o segredo de um cadastro iniciado (ainda desativado). */
export function salvarCadastro(linha) {
  return exigirBanco().from('user_mfa').upsert(linha, { onConflict: 'user_id' });
}

/** Ativa o 2FA só se ainda estiver desativado (atômico); data vazio = já estava ativo. */
export function ativarSeDesativado(userId, campos) {
  return exigirBanco().from('user_mfa').update(campos).eq('user_id', userId).eq('enabled', false).select('user_id');
}

/** Remove a configuração 2FA do usuário. */
export function remover(userId) {
  return exigirBanco().from('user_mfa').delete().eq('user_id', userId);
}

/** Consome o passo TOTP de forma atômica no PostgreSQL (data true = consumido agora). */
export function consumirTotp(userId, passo, atualizadoEmIso) {
  return exigirBanco().rpc('consumir_totp_mfa', { p_user_id: userId, p_passo: passo, p_atualizado_em: atualizadoEmIso });
}

/** Consome um código de recuperação de forma atômica no PostgreSQL ({ consumido, codigos_restantes }). */
export function consumirBackup(userId, hash, atualizadoEmIso) {
  return exigirBanco().rpc('consumir_backup_mfa', { p_user_id: userId, p_hash: hash, p_atualizado_em: atualizadoEmIso });
}
