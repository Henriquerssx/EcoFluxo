// Camada única de HTTP do navegador para o backend (/api/*, repassado pelo Next em next.config.ts).
// Todas as chamadas da plataforma passam por aqui, para que a falha de rede, a sessão expirada (401),
// o recurso inexistente (404), a falha do servidor (5xx) e a recusa com a mensagem do backend virem
// sempre o mesmo erro (ErroApi) e as mesmas mensagens na tela.
//
// Este módulo não conhece a sessão: quem chama informa o que fazer no 401 (`aoNaoAutorizar`). Assim
// lib/sessao.ts também pode usá-lo sem dependência circular.

/** Mensagens padrão mostradas ao usuário. */
export const MSG = {
  rede: 'Sem conexão com a plataforma. Tente de novo.',
  sessao: 'Sua sessão terminou. Entre de novo.',
  servidor: 'A plataforma não respondeu. Tente de novo.',
  recusado: 'Não foi possível salvar agora.',
  /** Telas de login e senha (sem sessão ainda): textos um pouco mais explicativos. */
  redeAuth: 'Sem conexão com a plataforma. Confira a internet e tente de novo.',
  servidorAuth: 'A plataforma não respondeu. Tente de novo em instantes.',
} as const;

/**
 * - rede: o pedido nem chegou (sem internet, servidor fora, tempo esgotado);
 * - sessao: 401 numa rota que exige login;
 * - nao-encontrado: 404;
 * - servidor: 5xx sem mensagem útil para o usuário;
 * - recusado: o backend recusou o pedido (4xx, ou 5xx repassado) e explicou o motivo em `erro`.
 */
export type CodigoErroApi = 'rede' | 'sessao' | 'nao-encontrado' | 'servidor' | 'recusado';

export class ErroApi extends Error {
  readonly codigo: CodigoErroApi;
  /** Status HTTP (null quando o pedido não chegou ao servidor). */
  readonly status: number | null;
  /** Corpo JSON da resposta de erro, quando havia um. */
  readonly corpo: unknown;
  constructor(codigo: CodigoErroApi, mensagem: string, status: number | null = null, corpo: unknown = null) {
    super(mensagem);
    this.name = 'ErroApi';
    this.codigo = codigo;
    this.status = status;
    this.corpo = corpo;
  }
}

export interface Mensagens {
  rede: string;
  sessao: string;
  /** null: no 5xx vale a mensagem do backend (ou `recusado`), sem o texto genérico. */
  servidor: string | null;
  recusado: string;
}

export interface OpcoesRequisicao {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Enviado como JSON (com Content-Type). */
  corpo?: unknown;
  cabecalhos?: Record<string, string>;
  cache?: RequestCache;
  sinal?: AbortSignal;
  /** Chamado na resposta 401 (sessão expirada); com ele, o 401 vira ErroApi('sessao'). */
  aoNaoAutorizar?: (() => void | Promise<void>) | null;
  mensagens?: Partial<Mensagens>;
  /**
   * Status 5xx cuja mensagem do backend vai para a tela (ex.: 502 = broker/serviço externo fora, com
   * explicação; 503 = serviço desligado). Padrão: [502].
   */
  repassar5xx?: readonly number[];
}

const PADRAO: Mensagens = { rede: MSG.rede, sessao: MSG.sessao, servidor: MSG.servidor, recusado: MSG.recusado };

/** Mensagem e código do erro de uma resposta não-ok (função pura, usada também nos testes). */
export function erroDaResposta(status: number, corpo: unknown, o: Pick<OpcoesRequisicao, 'mensagens' | 'repassar5xx'> = {}): ErroApi {
  const m = { ...PADRAO, ...o.mensagens };
  const doServidor = (corpo as { erro?: unknown } | null)?.erro;
  const motivo = typeof doServidor === 'string' && doServidor ? doServidor : null;
  if (status === 404) return new ErroApi('nao-encontrado', motivo ?? m.recusado, status, corpo);
  if (status >= 500 && !(o.repassar5xx ?? [502]).includes(status) && m.servidor !== null) return new ErroApi('servidor', m.servidor, status, corpo);
  return new ErroApi('recusado', motivo ?? m.recusado, status, corpo);
}

/**
 * fetch com os erros padronizados: falha de rede vira ErroApi('rede'); 401 chama `aoNaoAutorizar` e
 * vira ErroApi('sessao') (se informado). As demais respostas voltam como vieram (o corpo não é lido).
 */
export async function requisitar(url: string, o: OpcoesRequisicao = {}): Promise<Response> {
  const m = { ...PADRAO, ...o.mensagens };
  const temCorpo = o.corpo !== undefined;
  let r: Response;
  try {
    r = await fetch(url, {
      method: o.metodo ?? 'GET',
      cache: o.cache,
      signal: o.sinal,
      headers: temCorpo || o.cabecalhos ? { ...(temCorpo ? { 'Content-Type': 'application/json' } : {}), ...o.cabecalhos } : undefined,
      body: temCorpo ? JSON.stringify(o.corpo) : undefined,
    });
  } catch {
    throw new ErroApi('rede', m.rede);
  }
  if (r.status === 401 && o.aoNaoAutorizar) {
    await o.aoNaoAutorizar();
    throw new ErroApi('sessao', m.sessao, 401);
  }
  return r;
}

const lerCorpo = (r: Response): Promise<unknown> => r.json().catch(() => ({}));

/** Pedido JSON: devolve o corpo e a resposta; qualquer resposta não-ok vira ErroApi com a mensagem certa. */
export async function pedirJson<T>(url: string, o: OpcoesRequisicao = {}): Promise<{ dados: T; resposta: Response }> {
  const r = await requisitar(url, o);
  const corpo = await lerCorpo(r);
  if (!r.ok) throw erroDaResposta(r.status, corpo, o);
  return { dados: corpo as T, resposta: r };
}

/**
 * Leitura tolerante (GET das telas): devolve null em qualquer falha, para a tela mostrar o estado vazio
 * ou de erro. O 401 ainda chama `aoNaoAutorizar`.
 */
export async function lerJsonOuNull<T>(url: string, o: OpcoesRequisicao = {}): Promise<{ dados: T; resposta: Response } | null> {
  try {
    const r = await requisitar(url, { cache: 'no-store', ...o });
    if (!r.ok) return null;
    return { dados: (await r.json()) as T, resposta: r };
  } catch {
    return null;
  }
}

