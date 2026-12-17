// Supabase Auth (auth.users): senha, recuperação, token do link de redefinição e app_metadata. Devolve o
// resultado do Supabase ({ data, error }) sem lançar: a regra (mensagens, códigos, fail-closed) fica em
// services/authService.js. Todas as funções exigem o banco configurado (erro 503 sem ele).
import { createClient } from '@supabase/supabase-js';
import { config } from '../config/index.js';
import { exigirBanco } from '../database/supabase.js';

// Cliente descartável: o login troca a credencial do cliente, e o cliente principal precisa continuar
// com a chave de serviço. flowType 'implicit': o link do e-mail volta com o token no # da URL, que
// RedefinirSenha.tsx lê.
const clienteDescartavel = () => createClient(config.supabase.url, config.supabase.chaveServico, { auth: { persistSession: false, autoRefreshToken: false, flowType: 'implicit' } });

/** Confere e-mail e senha; a sessão do Supabase Auth é encerrada logo em seguida (a plataforma usa a própria). */
export async function entrarComSenha(email, senha) {
  exigirBanco();
  const cliente = clienteDescartavel();
  const r = await cliente.auth.signInWithPassword({ email, password: senha });
  if (!r.error && r.data?.user) cliente.auth.signOut({ scope: 'local' }).catch(() => {});
  return r;
}

/** Pede ao Supabase o e-mail com o link de redefinição de senha. */
export function enviarRecuperacao(email, redirectTo) {
  exigirBanco();
  return clienteDescartavel().auth.resetPasswordForEmail(email, { redirectTo });
}

/** Usuário do Supabase Auth dono do token (link de recuperação). */
export function usuarioDoToken(token) {
  return exigirBanco().auth.getUser(token);
}

/** Usuário do Supabase Auth pelo id (app_metadata.predios do técnico). */
export function usuarioPorId(id) {
  return exigirBanco().auth.admin.getUserById(id);
}

/** Troca a senha do usuário. */
export function trocarSenha(id, senha) {
  return exigirBanco().auth.admin.updateUserById(id, { password: senha });
}

/** Revoga no Supabase Auth todas as sessões do token (link de recuperação já usado). */
export function revogarSessoesDoToken(token) {
  return exigirBanco().auth.admin.signOut(token, 'global');
}
