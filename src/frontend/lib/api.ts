// Chamadas ao backend. As rotas /api/* são repassadas pelo Next (next.config.ts).
// O tratamento de falhas fica para a próxima sprint: por enquanto, sem resposta válida o painel
// mostra os dados vazios.
import type { Alertas, Ativos, Saude, VisaoGeral } from './tipos';

export const URL_VISAO_GERAL = '/api/visao-geral';

/** Painel sem nenhuma leitura: todos os campos vazios. */
export const VAZIO: VisaoGeral = {
  atualizadoEm: '',
  escopo: 'all',
  sites: [],
  totais: { sites: 0, ativos: 0, dispositivos: 0, conectados: 0 },
  energia: null,
  agua: null,
  alertas: { abertos: 0, criticos: 0, pendentes: 0, lista: [] },
  reconhecimento: { todos: { total: 0, reconhecidos: 0 }, criticos: { total: 0, reconhecidos: 0 } },
  disponibilidade: { percentual: null, foraDoNormal: 0, desconectados: 0 },
  mapa: { dias: [], linhas: [] },
  ativosAtencao: [],
  leituras24h: { total: 0, validas: 0, falhas: 0 },
  ultimasLeituras: [],
  medicoes: [],
  dispositivos: [],
  ciclosSemLeitura: 3,
};

/** Dados do banco, ou null se o backend não respondeu com dados. */
export async function buscarVisaoGeral(): Promise<VisaoGeral | null> {
  try {
    const r = await fetch(URL_VISAO_GERAL, { cache: 'no-store' });
    if (!r.ok) return null;
    return (await r.json()) as VisaoGeral;
  } catch {
    return null;
  }
}

export async function buscarSaude(): Promise<Saude | null> {
  try {
    const r = await fetch('/api/saude', { cache: 'no-store' });
    return r.ok ? ((await r.json()) as Saude) : null;
  } catch {
    return null;
  }
}

async function buscarJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Ativos com as leituras consolidadas, ou null se o backend não respondeu com dados. */
export const buscarAtivos = () => buscarJson<Ativos>('/api/ativos');
/** Alertas dos últimos 30 dias, ou null se o backend não respondeu com dados. */
export const buscarAlertas = () => buscarJson<Alertas>('/api/alertas');
