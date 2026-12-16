'use client';
// Usuário logado (RF01), lido de /api/auth/sessao. Substitui o usuário fixo do protótipo.
import { useSyncExternalStore } from 'react';
import type { Perfil } from './acesso';
import { limparDadosOffline } from './pwa';
import { ErroApi, MSG, pedirJson, requisitar, type OpcoesRequisicao } from './http';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  nomePerfil: string;
  iniciais: string;
  expiraEm: string;
  /** Prédios sob a responsabilidade do técnico (app_metadata.predios). */
  predios?: string[];
}

let atual: Usuario | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

/** Usuário da sessão (null antes de carregar ou sem login). */
export const usuarioAtual = () => atual;
export const primeiroNome = (u: Usuario | null) => (u?.nome ?? '').trim().split(/\s+/)[0] || 'equipe';

export function useUsuario() {
  return useSyncExternalStore(
    (f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    () => atual,
    () => null,
  );
}

// Sessão que não carregou por falta de conexão (sem rede, servidor fora ou sem cópia salva no aparelho).
// A tela mostra "Sem conexão" e tenta de novo, em vez de ficar em branco.
let semConexao = false;
export function useSessaoSemConexao() {
  return useSyncExternalStore(
    (f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    () => semConexao,
    () => false,
  );
}
const marcarConexao = (falhou: boolean) => { if (semConexao !== falhou) { semConexao = falhou; avisar(); } };

/** Confere a sessão no backend. Sem sessão válida, limpa o cookie e vai para o login. */
export async function carregarSessao(): Promise<Usuario | null> {
  let r: Response;
  try {
    r = await requisitar('/api/auth/sessao', { cache: 'no-store' });
  } catch {
    marcarConexao(true);
    return null;
  }
  if (r.status === 401) { await encerrarEIrParaLogin(); return null; }
  if (!r.ok) { marcarConexao(r.status >= 500); return null; }
  try {
    atual = ((await r.json()) as { usuario: Usuario }).usuario;
  } catch {
    marcarConexao(true);
    return null;
  }
  marcarConexao(false);
  avisar();
  return atual;
}

/**
 * Confere a sessão quando algo caiu (ex.: o fluxo de eventos ao vivo): 'expirada' (401, já leva ao
 * login), 'ativa' (o servidor respondeu sem 401) ou 'sem-rede' (o pedido nem chegou).
 */
export async function conferirSessao(): Promise<'ativa' | 'expirada' | 'sem-rede'> {
  try {
    await requisitar('/api/auth/sessao', { cache: 'no-store', aoNaoAutorizar: sessaoCaiu });
    return 'ativa';
  } catch (e) {
    return e instanceof ErroApi && e.codigo === 'sessao' ? 'expirada' : 'sem-rede';
  }
}

export type ResultadoLogin =
  | { requer2FA: false; usuario: Usuario }
  | { requer2FA: true; email: string };

export interface Status2FA {
  ativo: boolean;
  codigosRestantes: number;
  atualizadoEm: string | null;
  migracaoPendente?: boolean;
}

export interface Config2FA {
  otpauthUrl: string;
  qrSvgDataUrl: string;
  segredoManual: string;
}

// Rotas de login e senha: sem sessão ainda, o 401 é a recusa do pedido (senha errada, código inválido),
// não sessão expirada. 502/503 trazem a explicação do backend (ex.: login com Google desligado).
const AUTH: OpcoesRequisicao = { mensagens: { rede: MSG.redeAuth, servidor: MSG.servidorAuth }, repassar5xx: [502, 503] };
type RespostaAuth = { requer2FA?: boolean; usuario?: Usuario; erro?: string };

/** Login. Devolve o usuário (ou indica 2ª etapa 2FA), ou lança um erro com a mensagem para a tela. */
export async function entrar(email: string, senha: string): Promise<ResultadoLogin> {
  const fallback = 'E-mail ou senha incorretos.';
  // No login, o 502 (sem resposta do backend) mostra a mensagem genérica; só o 503 traz a explicação.
  const { dados: j } = await pedirJson<RespostaAuth>('/api/auth/entrar', { ...AUTH, repassar5xx: [503], metodo: 'POST', corpo: { email, senha }, mensagens: { ...AUTH.mensagens, recusado: fallback } });
  if (j.requer2FA) return { requer2FA: true, email: j.usuario?.email || email };
  if (!j.usuario) throw new ErroApi('recusado', j.erro || fallback);
  atual = j.usuario;
  avisar();
  return { requer2FA: false, usuario: j.usuario };
}

/** Confirma o 1º vínculo Google em domínio externo sem `hd` usando a senha atual da conta EcoFluxo. */
export async function confirmarVinculoGoogle(senha: string): Promise<ResultadoLogin> {
  const fallback = 'Não foi possível confirmar o vínculo com o Google.';
  const { dados: j } = await pedirJson<RespostaAuth>('/api/auth/google/vincular', { ...AUTH, metodo: 'POST', corpo: { senha }, mensagens: { ...AUTH.mensagens, recusado: fallback } });
  if (j.requer2FA) return { requer2FA: true, email: j.usuario?.email || '' };
  if (!j.usuario) throw new ErroApi('recusado', j.erro || fallback);
  atual = j.usuario;
  avisar();
  return { requer2FA: false, usuario: j.usuario };
}

/** Conclui a 2ª etapa do login (TOTP 6 dígitos ou código de recuperação de uso único). */
export async function verificar2FA(codigo: string): Promise<Usuario> {
  const fallback = 'Código de verificação inválido.';
  const { dados: j } = await pedirJson<RespostaAuth>('/api/auth/2fa/verificar', { ...AUTH, metodo: 'POST', corpo: { codigo }, mensagens: { ...AUTH.mensagens, recusado: fallback } });
  if (!j.usuario) throw new ErroApi('recusado', j.erro || fallback);
  atual = j.usuario;
  avisar();
  return j.usuario;
}

/** Rotas de 2FA da conta logada: 401 encerra a sessão (menos ao desativar, onde 401 é senha/código errado). */
async function chamarJson2FA<T>(url: string, metodo: 'GET' | 'POST', corpo?: object): Promise<T> {
  const { dados } = await pedirJson<T>(url, {
    metodo, corpo, cache: 'no-store',
    aoNaoAutorizar: url === '/api/auth/2fa/desativar' ? null : encerrarEIrParaLogin,
    mensagens: { rede: MSG.redeAuth, sessao: 'Sessão expirada.', servidor: null, recusado: 'Não foi possível concluir a operação 2FA agora.' },
  });
  return dados;
}

export const obterStatus2FA = () => chamarJson2FA<Status2FA>('/api/auth/2fa/status', 'GET');
export const iniciar2FA = () => chamarJson2FA<Config2FA>('/api/auth/2fa/iniciar', 'POST');
export const ativar2FA = (codigo: string) => chamarJson2FA<{ ativo: boolean; codigosRecuperacao: string[] }>('/api/auth/2fa/ativar', 'POST', { codigo });
export const desativar2FA = (dados: { codigo?: string; senha?: string }) => chamarJson2FA<{ ativo: boolean }>('/api/auth/2fa/desativar', 'POST', dados);

/** POST em JSON para as rotas públicas de senha; devolve a mensagem do backend ou lança erro. */
async function postarAuth(url: string, corpo: object): Promise<string> {
  const { dados } = await pedirJson<{ mensagem?: string }>(url, { ...AUTH, metodo: 'POST', corpo, mensagens: { ...AUTH.mensagens, recusado: 'Não foi possível concluir agora.' } });
  return dados.mensagem ?? '';
}

/** Pede o e-mail de recuperação. A resposta é a mesma exista a conta ou não. */
export const recuperarSenha = (email: string) => postarAuth('/api/auth/recuperar', { email });
/** Troca a senha com o token do link do e-mail. */
export const redefinirSenha = (token: string, senha: string) => postarAuth('/api/auth/redefinir', { token, senha });

/** Sair: encerra a sessão no backend e volta para o login (recarrega a página, sem dados na memória). */
export async function sair() {
  try { await requisitar('/api/auth/sair', { metodo: 'POST' }); } catch { /* o cookie expira sozinho */ }
  await limparDadosOffline();   // PWA: os dados salvos no aparelho não ficam para o próximo usuário
  atual = null;
  location.replace('/login');
}

let saindo = false;
async function encerrarEIrParaLogin() {
  if (saindo) return;
  saindo = true;
  try { await requisitar('/api/auth/sair', { metodo: 'POST' }); } catch { /* segue para o login */ }
  await limparDadosOffline();
  atual = null;
  location.replace('/login?sair=1&volta=' + encodeURIComponent(location.pathname));
}

/** Resposta 401 de qualquer rota de dados: a sessão caiu (expirou ou o servidor reiniciou). */
export function sessaoCaiu() {
  void encerrarEIrParaLogin();
}
