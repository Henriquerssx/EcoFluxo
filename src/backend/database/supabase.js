// Conexão com o banco (Supabase/PostgreSQL). Usa a chave de serviço, que ignora a RLS:
// por isso este cliente só existe no servidor (RNF06).
import { createClient } from '@supabase/supabase-js';
import { config, faltando } from '../config/index.js';

const ausentes = faltando('supabase');

export const supabase = ausentes.length
  ? null
  : createClient(config.supabase.url, config.supabase.chaveServico, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

export const bancoAusente = ausentes;

// Lança um erro legível quando o banco não está configurado.
export function exigirBanco() {
  if (!supabase) {
    const erro = new Error('Banco não configurado: preencha ' + ausentes.join(', ') + ' no arquivo src/backend/.env.');
    erro.status = 503;
    throw erro;
  }
  return supabase;
}

// Transforma o erro do Supabase em exceção, com a operação que falhou.
export function verificar({ data, error, count }, operacao) {
  if (error) {
    const e = new Error(operacao + ': ' + error.message);
    e.status = 502;
    e.codigo = error.code ?? null;   // SQLSTATE do PostgreSQL (ex.: 23505, 42P10), quando houver
    throw e;
  }
  return count !== undefined && count !== null && data === null ? count : data;
}
