// Fechamentos diários do consumo (tabela fechamentos_diarios, database/fechamento-diario.sql). Devolve o
// resultado do Supabase ({ data, error }) sem lançar: services/fechamentoService.js trata a tabela ausente
// (fechamentos na memória) e confere antes se o banco está configurado.
import { supabase } from '../database/supabase.js';

const TABELA = 'fechamentos_diarios';

/** Grava (ou regrava) os fechamentos, um por dia e edifício. */
export function gravar(linhas) {
  return supabase.from(TABELA).upsert(linhas, { onConflict: 'dia,edificio' });
}

/** Fechamentos de um período (dias AAAA-MM-DD, inclusive), do mais novo para o mais antigo. */
export function lerPeriodo(de, ate) {
  return supabase.from(TABELA).select('*').gte('dia', de).lte('dia', ate).order('dia', { ascending: false });
}
