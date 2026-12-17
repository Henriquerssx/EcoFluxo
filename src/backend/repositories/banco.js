// Disponibilidade do banco para os serviços, sem expor o cliente Supabase fora dos repositórios.
import { exigirBanco, supabase } from '../database/supabase.js';

/** true se o banco está configurado (sem ele, o backend roda em modo local, com dados na memória). */
export const bancoConfigurado = () => !!supabase;

/** Lança o erro 503 legível quando o banco não está configurado (database/supabase.js). */
export function garantirBanco() {
  exigirBanco();
}
