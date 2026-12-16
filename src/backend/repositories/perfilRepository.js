// Perfis da plataforma (tabela profiles): papel RBAC do login com senha.
import { exigirBanco, verificar } from '../database/supabase.js';

const CAMPOS = 'id, full_name, email, role';

/** Perfil pelo id (login com senha), ou null. */
export async function buscarPorId(id) {
  return verificar(await exigirBanco().from('profiles').select(CAMPOS).eq('id', id).maybeSingle(), 'Buscar perfil');
}
