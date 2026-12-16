// Chamadas ao backend. As rotas /api/* são repassadas pelo Next (next.config.ts).
// Sem resposta válida, as telas mostram o estado vazio ou de erro; as ações (atendimento, limites,
// avisos) devolvem a mensagem do servidor. Resposta 401 (sessão expirada) leva de volta ao login.
// Rede, 401, 404 e 5xx são tratados num lugar só (lib/http.ts, ErroApi); aqui ficam só as rotas.
import type { AcaoLuz, ComandoLuz, LuzAlerta, Alertas, Ativos, Campo, Comparacao, ConsolidadoAgua, DadosAviso, Fechamentos, PerfilSensorAguaId, SensoresAgua, DadosLimite, FichaAlerta, Indicadores, Limites, ResultadoFatura, Vibracao, VisaoGeral } from './tipos';
import { sessaoCaiu } from './sessao';
import { ajustarRelogio } from './relogio';
import { ErroApi, lerJsonOuNull, pedirJson, type OpcoesRequisicao } from './http';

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

/** Rotas de dados: a resposta 401 (sessão expirada) leva ao login. */
const COM_SESSAO: OpcoesRequisicao = { aoNaoAutorizar: sessaoCaiu };

/** Dados do banco, ou null se o backend não respondeu com dados. */
export async function buscarVisaoGeral(): Promise<VisaoGeral | null> {
  return (await lerJsonOuNull<VisaoGeral>(URL_VISAO_GERAL, COM_SESSAO))?.dados ?? null;
}

async function buscarJson<T>(url: string): Promise<T | null> {
  const res = await lerJsonOuNull<T>(url, COM_SESSAO);
  if (!res) return null;
  acertarRelogio(res.resposta, res.dados);
  return res.dados;
}

/** Ativos com as leituras consolidadas, ou null se o backend não respondeu com dados. */
export const buscarAtivos = () => buscarJson<Ativos>('/api/ativos');
/** Alertas dos últimos 30 dias, ou null se o backend não respondeu com dados. */
export const buscarAlertas = () => buscarJson<Alertas>('/api/alertas');
/** Vibração do ar-condicionado (MPU-6050): leitura atual, limites e série das últimas horas (gestor e técnico). */
export const buscarVibracao = (horas: 1 | 6 | 24 = 6) => buscarJson<Vibracao>('/api/vibracao?horas=' + horas);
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

export type RespostaFicha = { ficha: FichaAlerta | null; erro: 'nao-encontrado' | 'rede' | null };
/** Ficha de um alerta: distingue alerta inexistente (ou de outro prédio) de falha de conexão. */
async function buscarFichaEm(url: string): Promise<RespostaFicha> {
  try {
    const { dados, resposta } = await pedirJson<FichaAlerta>(url, { ...COM_SESSAO, cache: 'no-store' });
    acertarRelogio(resposta, dados);
    return { ficha: dados, erro: null };
  } catch (e) {
    return { ficha: null, erro: e instanceof ErroApi && e.codigo === 'nao-encontrado' ? 'nao-encontrado' : 'rede' };
  }
}
/** Ficha do alerta (técnico). */
export const buscarFicha = (id: string) => buscarFichaEm('/api/campo/alertas/' + encodeURIComponent(id));
/** Ficha somente leitura de um alerta (gestor): histórico e registro do técnico. */
export const buscarDetalheAlerta = (id: string) => buscarFichaEm('/api/alertas/' + encodeURIComponent(id));

/** Chave de idempotência de cada ação (o backend não repete uma ação com a mesma chave). */
const novaChave = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));

/**
 * Ação do técnico sobre um alerta; lança ErroApi com a mensagem do servidor. Vai com Idempotency-Key:
 * se a resposta se perder e a ação for reenviada, o backend não a executa de novo. Sem internet, o
 * service worker guarda a ação no aparelho e responde 202 (offline).
 */
async function acaoAlerta(id: string, acao: 'atendimento' | 'resolver', corpo?: object): Promise<{ offline: boolean }> {
  const { resposta } = await pedirJson<unknown>('/api/campo/alertas/' + encodeURIComponent(id) + '/' + acao, {
    ...COM_SESSAO, metodo: 'POST', corpo: corpo ?? {}, cabecalhos: { 'Idempotency-Key': novaChave() },
  });
  return { offline: resposta.status === 202 };
}
export const iniciarAtendimento = (id: string) => acaoAlerta(id, 'atendimento');
export const resolverAlerta = (id: string, dados: { descricao: string; os: string }) => acaoAlerta(id, 'resolver', dados);

/** Pedido que altera algo (limites e avisos do gestor): lança ErroApi com a mensagem. */
async function enviar(url: string, metodo: 'POST' | 'PUT' | 'DELETE', corpo?: object): Promise<void> {
  await pedirJson<unknown>(url, { ...COM_SESSAO, metodo, corpo });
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
  const res = await pedirJson<ResultadoFatura>('/api/faturas/validar', {
    ...COM_SESSAO, metodo: 'POST', corpo: dados, mensagens: { recusado: 'Não foi possível conferir a fatura agora.' },
  });
  return res.dados;
}
/** Gestão informa qual sensor de água o dispositivo usa (sensor_id não reconhecido). */
export const informarSensorAgua = (dispositivo: string, sensorId: string, perfil: PerfilSensorAguaId) =>
  enviar('/api/sensores-agua/identificar', 'POST', { dispositivo, sensorId, perfil });

/** Luz de alerta (CT56): aparelhos, comunicação, estado pelos alertas e último comando manual. */
export const buscarLuzAlerta = () => buscarJson<LuzAlerta>('/api/luz-alerta');
/**
 * Acende, apaga ou devolve ao automático. Devolve o comando com a confirmação do broker; erro com o
 * motivo (aqui o 5xx também traz o motivo do backend, ex.: o broker não confirmou).
 */
export async function comandarLuzAlerta(dispositivo: string, acao: AcaoLuz): Promise<ComandoLuz> {
  const res = await pedirJson<ComandoLuz>('/api/luz-alerta', {
    ...COM_SESSAO, metodo: 'POST', corpo: { dispositivo, acao }, mensagens: { servidor: null, recusado: 'Não foi possível enviar o comando agora.' },
  });
  return res.dados;
}
