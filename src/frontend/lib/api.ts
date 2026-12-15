// Chamadas ao backend. As rotas /api/* são repassadas pelo Next (next.config.ts).
// Sem resposta válida, as telas mostram o estado vazio ou de erro; as ações (atendimento, limites,
// avisos) devolvem a mensagem do servidor. Resposta 401 (sessão expirada) leva de volta ao login.
import type { AcaoLuz, ComandoLuz, LuzAlerta, Alertas, Ativos, Campo, Comparacao, ConsolidadoAgua, DadosAviso, Fechamentos, PerfilSensorAguaId, SensoresAgua, DadosLimite, FichaAlerta, Indicadores, Limites, ResultadoFatura, VisaoGeral } from './tipos';
import { sessaoCaiu } from './sessao';
import { ajustarRelogio } from './relogio';

/** Resposta nova do servidor (não do cache offline do PWA): o "atualizadoEm" dela acerta o relógio. */
function acertarRelogio(r: Response, dados: unknown) {
  if (r.headers.get('X-EcoFluxo-Offline')) return;
  ajustarRelogio((dados as { atualizadoEm?: unknown } | null)?.atualizadoEm);
}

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
    if (r.status === 401) sessaoCaiu();
    if (!r.ok) return null;
    return (await r.json()) as VisaoGeral;
  } catch {
    return null;
  }
}

async function buscarJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (r.status === 401) sessaoCaiu();
    if (!r.ok) return null;
    const dados = (await r.json()) as T;
    acertarRelogio(r, dados);
    return dados;
  } catch {
    return null;
  }
}

/** Ativos com as leituras consolidadas, ou null se o backend não respondeu com dados. */
export const buscarAtivos = () => buscarJson<Ativos>('/api/ativos');
/** Alertas dos últimos 30 dias, ou null se o backend não respondeu com dados. */
export const buscarAlertas = () => buscarJson<Alertas>('/api/alertas');
/** Indicadores de consumo (consultor ESG). */
export const buscarIndicadores = () => buscarJson<Indicadores>('/api/indicadores');
/** Fila de campo (técnico de manutenção). */
export const buscarCampo = () => buscarJson<Campo>('/api/campo');
/** Indicadores ESG de cada edifício no período (consultor ESG): intensidades, índice e rastreabilidade. */
export const buscarComparacao = (dias: '7' | '30' | '90') => buscarJson<Comparacao>('/api/comparacao?dias=' + dias);
/** Fechamentos diários do consumo (D-1 e anteriores), para o gestor e o consultor. */
export const buscarFechamentos = (dias = 7) => buscarJson<Fechamentos>('/api/fechamentos?dias=' + dias);
/** Sensor de água de cada dispositivo (YF-S201 ou TUF-2000M) e as identificações pendentes. */
export const buscarSensoresAgua = () => buscarJson<SensoresAgua>('/api/sensores-agua');
/** Leituras de água consolidadas por sensor no período (exportação). */
export const buscarConsolidadoAgua = (dias: number) => buscarJson<ConsolidadoAgua>('/api/sensores-agua/consolidado?dias=' + dias);
/** Ficha do alerta (técnico): distingue alerta inexistente (ou de outro prédio) de falha de conexão. */
export async function buscarFicha(id: string): Promise<{ ficha: FichaAlerta | null; erro: 'nao-encontrado' | 'rede' | null }> {
  try {
    const r = await fetch('/api/campo/alertas/' + encodeURIComponent(id), { cache: 'no-store' });
    if (r.status === 401) { sessaoCaiu(); return { ficha: null, erro: 'rede' }; }
    if (r.status === 404) return { ficha: null, erro: 'nao-encontrado' };
    if (!r.ok) return { ficha: null, erro: 'rede' };
    const ficha = (await r.json()) as FichaAlerta;
    acertarRelogio(r, ficha);
    return { ficha, erro: null };
  } catch {
    return { ficha: null, erro: 'rede' };
  }
}

/** Ação do técnico sobre um alerta; lança erro com a mensagem do servidor. */
/**
 * Ação do técnico. Vai com Idempotency-Key: se a resposta se perder e a ação for reenviada, o backend não
 * a executa de novo. Sem internet, o service worker guarda a ação no aparelho e responde 202 (offline).
 */
async function acaoAlerta(id: string, acao: 'atendimento' | 'resolver', corpo?: object): Promise<{ offline: boolean }> {
  let r: Response;
  const chave = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  try {
    r = await fetch('/api/campo/alertas/' + encodeURIComponent(id) + '/' + acao, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': chave }, body: JSON.stringify(corpo ?? {}),
    });
  } catch {
    throw new Error('Sem conexão com a plataforma. Tente de novo.');
  }
  if (r.status === 401) { sessaoCaiu(); throw new Error('Sua sessão terminou. Entre de novo.'); }
  if (!r.ok) {
    const j = (await r.json().catch(() => ({}))) as { erro?: string };
    throw new Error(r.status >= 500 && r.status !== 502 ? 'A plataforma não respondeu. Tente de novo.' : j.erro || 'Não foi possível salvar agora.');
  }
  return { offline: r.status === 202 };
}
export const iniciarAtendimento = (id: string) => acaoAlerta(id, 'atendimento');

/** Pedido que altera algo (limites e avisos do gestor): devolve o JSON ou lança erro com a mensagem. */
async function enviar(url: string, metodo: 'POST' | 'PUT' | 'DELETE', corpo?: object): Promise<void> {
  let r: Response;
  try {
    r = await fetch(url, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
  } catch {
    throw new Error('Sem conexão com a plataforma. Tente de novo.');
  }
  if (r.status === 401) { sessaoCaiu(); throw new Error('Sua sessão terminou. Entre de novo.'); }
  if (!r.ok) {
    const j = (await r.json().catch(() => ({}))) as { erro?: string };
    throw new Error(r.status >= 500 && r.status !== 502 ? 'A plataforma não respondeu. Tente de novo.' : j.erro || 'Não foi possível salvar agora.');
  }
}
/** Ficha somente leitura de um alerta (gestor): histórico e registro do técnico. */
export async function buscarDetalheAlerta(id: string): Promise<{ ficha: FichaAlerta | null; erro: 'nao-encontrado' | 'rede' | null }> {
  try {
    const r = await fetch('/api/alertas/' + encodeURIComponent(id), { cache: 'no-store' });
    if (r.status === 401) { sessaoCaiu(); return { ficha: null, erro: 'rede' }; }
    if (r.status === 404) return { ficha: null, erro: 'nao-encontrado' };
    if (!r.ok) return { ficha: null, erro: 'rede' };
    const ficha = (await r.json()) as FichaAlerta;
    acertarRelogio(r, ficha);
    return { ficha, erro: null };
  } catch {
    return { ficha: null, erro: 'rede' };
  }
}

const rotaLimite = (ativoId: string, medicao: string) => '/api/limites/' + encodeURIComponent(ativoId) + '/' + encodeURIComponent(medicao);
/** Limites de alerta de cada ativo (gestor). */
export const buscarLimites = () => buscarJson<Limites>('/api/limites');
export const salvarLimite = (ativoId: string, medicao: string, dados: DadosLimite) => enviar(rotaLimite(ativoId, medicao), 'PUT', dados);
export const restaurarLimite = (ativoId: string, medicao: string) => enviar(rotaLimite(ativoId, medicao), 'DELETE');
/** Aviso do gestor para os técnicos sobre um ativo. */
export const enviarAviso = (dados: DadosAviso) => enviar('/api/avisos', 'POST', dados);

/** Validação automática de fatura (consultor): compara com a medição e a tarifa contratada. */
export async function validarFatura(dados: Record<string, string>): Promise<ResultadoFatura> {
  let r: Response;
  try {
    r = await fetch('/api/faturas/validar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
  } catch {
    throw new Error('Sem conexão com a plataforma. Tente de novo.');
  }
  if (r.status === 401) { sessaoCaiu(); throw new Error('Sua sessão terminou. Entre de novo.'); }
  const j = (await r.json().catch(() => ({}))) as ResultadoFatura & { erro?: string };
  if (!r.ok) throw new Error(r.status >= 500 && r.status !== 502 ? 'A plataforma não respondeu. Tente de novo.' : j.erro || 'Não foi possível conferir a fatura agora.');
  return j;
}
/** Gestão informa qual sensor de água o dispositivo usa (sensor_id não reconhecido). */
export const informarSensorAgua = (dispositivo: string, sensorId: string, perfil: PerfilSensorAguaId) =>
  enviar('/api/sensores-agua/identificar', 'POST', { dispositivo, sensorId, perfil });
export const resolverAlerta = (id: string, dados: { descricao: string; os: string }) => acaoAlerta(id, 'resolver', dados);

/** Luz de alerta (CT56): aparelhos, comunicação, estado pelos alertas e último comando manual. */
export const buscarLuzAlerta = () => buscarJson<LuzAlerta>('/api/luz-alerta');
/** Acende, apaga ou devolve ao automático. Devolve o comando com a confirmação do broker; erro com o motivo. */
export async function comandarLuzAlerta(dispositivo: string, acao: AcaoLuz): Promise<ComandoLuz> {
  let r: Response;
  try {
    r = await fetch('/api/luz-alerta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dispositivo, acao }) });
  } catch {
    throw new Error('Sem conexão com a plataforma. Tente de novo.');
  }
  if (r.status === 401) { sessaoCaiu(); throw new Error('Sua sessão terminou. Entre de novo.'); }
  const j = (await r.json().catch(() => ({}))) as ComandoLuz & { erro?: string };
  if (!r.ok) throw new Error(j.erro || 'Não foi possível enviar o comando agora.');
  return j;
}
