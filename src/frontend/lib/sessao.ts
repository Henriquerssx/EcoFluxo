'use client';
// Usuário logado (RF01), lido de /api/auth/sessao. Substitui o usuário fixo do protótipo.
import { useSyncExternalStore } from 'react';
import type { Perfil } from './acesso';
import { limparDadosOffline } from './pwa';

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
  try {
    const r = await fetch('/api/auth/sessao', { cache: 'no-store' });
    if (r.status === 401) { await encerrarEIrParaLogin(); return null; }
    if (!r.ok) { marcarConexao(r.status >= 500); return null; }
    atual = ((await r.json()) as { usuario: Usuario }).usuario;
    marcarConexao(false);
    avisar();
    return atual;
  } catch {
    marcarConexao(true);
    return null;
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

/** Login. Devolve o usuário (ou indica 2ª etapa 2FA), ou lança um erro com a mensagem para a tela. */
export async function entrar(email: string, senha: string): Promise<ResultadoLogin> {
  let r: Response;
  try {
    r = await fetch('/api/auth/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, senha }) });
  } catch {
    throw new Error('Sem conexão com a plataforma. Confira a internet e tente de novo.');
  }
  const j = (await r.json().catch(() => ({}))) as { requer2FA?: boolean; usuario?: Usuario; erro?: string };
  if (r.ok && j.requer2FA) {
    return { requer2FA: true, email: j.usuario?.email || email };
  }
  if (!r.ok || !j.usuario) {
    if (r.status >= 500 && r.status !== 503) throw new Error('A plataforma não respondeu. Tente de novo em instantes.');
    throw new Error(j.erro || 'E-mail ou senha incorretos.');
  }
  atual = j.usuario;
  avisar();
  return { requer2FA: false, usuario: j.usuario };
}

/** Confirma o 1º vínculo Google em domínio externo sem `hd` usando a senha atual da conta EcoFluxo. */
export async function confirmarVinculoGoogle(senha: string): Promise<ResultadoLogin> {
  let r: Response;
  try {
    r = await fetch('/api/auth/google/vincular', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senha }),
    });
  } catch {
    throw new Error('Sem conexão com a plataforma. Confira a internet e tente de novo.');
  }
  const j = (await r.json().catch(() => ({}))) as { requer2FA?: boolean; usuario?: Usuario; erro?: string };
  if (r.ok && j.requer2FA) {
    return { requer2FA: true, email: j.usuario?.email || '' };
  }
  if (!r.ok || !j.usuario) {
    if (r.status >= 500 && r.status !== 503 && r.status !== 502) throw new Error('A plataforma não respondeu. Tente de novo em instantes.');
    throw new Error(j.erro || 'Não foi possível confirmar o vínculo com o Google.');
  }
  atual = j.usuario;
  avisar();
  return { requer2FA: false, usuario: j.usuario };
}

/** Conclui a 2ª etapa do login (TOTP 6 dígitos ou código de recuperação de uso único). */
export async function verificar2FA(codigo: string): Promise<Usuario> {
  let r: Response;
  try {
    r = await fetch('/api/auth/2fa/verificar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo }),
    });
  } catch {
    throw new Error('Sem conexão com a plataforma. Confira a internet e tente de novo.');
  }
  const j = (await r.json().catch(() => ({}))) as { usuario?: Usuario; erro?: string };
  if (!r.ok || !j.usuario) {
    throw new Error(r.status >= 500 && r.status !== 503 && r.status !== 502 ? 'A plataforma não respondeu. Tente de novo em instantes.' : j.erro || 'Código de verificação inválido.');
  }
  atual = j.usuario;
  avisar();
  return j.usuario;
}

async function chamarJson2FA<T>(url: string, metodo: 'GET' | 'POST', corpo?: object): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method: metodo,
      cache: 'no-store',
      headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new Error('Sem conexão com a plataforma. Confira a internet e tente de novo.');
  }
  if (r.status === 401 && url !== '/api/auth/2fa/desativar') {
    await encerrarEIrParaLogin();
    throw new Error('Sessão expirada.');
  }
  const j = (await r.json().catch(() => ({}))) as T & { erro?: string };
  if (!r.ok) {
    throw new Error(j.erro || 'Não foi possível concluir a operação 2FA agora.');
  }
  return j;
}

export const obterStatus2FA = () => chamarJson2FA<Status2FA>('/api/auth/2fa/status', 'GET');
export const iniciar2FA = () => chamarJson2FA<Config2FA>('/api/auth/2fa/iniciar', 'POST');
export const ativar2FA = (codigo: string) => chamarJson2FA<{ ativo: boolean; codigosRecuperacao: string[] }>('/api/auth/2fa/ativar', 'POST', { codigo });
export const desativar2FA = (dados: { codigo?: string; senha?: string }) => chamarJson2FA<{ ativo: boolean }>('/api/auth/2fa/desativar', 'POST', dados);

/** POST em JSON para as rotas públicas de senha; devolve a mensagem do backend ou lança erro. */
async function postarAuth(url: string, corpo: object): Promise<string> {
  let r: Response;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  } catch {
    throw new Error('Sem conexão com a plataforma. Confira a internet e tente de novo.');
  }
  const j = (await r.json().catch(() => ({}))) as { mensagem?: string; erro?: string };
  if (!r.ok) throw new Error(r.status >= 500 && r.status !== 503 && r.status !== 502 ? 'A plataforma não respondeu. Tente de novo em instantes.' : j.erro || 'Não foi possível concluir agora.');
  return j.mensagem ?? '';
}

/** Pede o e-mail de recuperação. A resposta é a mesma exista a conta ou não. */
export const recuperarSenha = (email: string) => postarAuth('/api/auth/recuperar', { email });
/** Troca a senha com o token do link do e-mail. */
export const redefinirSenha = (token: string, senha: string) => postarAuth('/api/auth/redefinir', { token, senha });

/** Sair: encerra a sessão no backend e volta para o login (recarrega a página, sem dados na memória). */
export async function sair() {
  try { await fetch('/api/auth/sair', { method: 'POST' }); } catch { /* o cookie expira sozinho */ }
  await limparDadosOffline();   // PWA: os dados salvos no aparelho não ficam para o próximo usuário
  atual = null;
  location.replace('/login');
}

let saindo = false;
async function encerrarEIrParaLogin() {
  if (saindo) return;
  saindo = true;
  try { await fetch('/api/auth/sair', { method: 'POST' }); } catch { /* segue para o login */ }
  await limparDadosOffline();
  atual = null;
  location.replace('/login?sair=1&volta=' + encodeURIComponent(location.pathname));
}

/** Resposta 401 de qualquer rota de dados: a sessão caiu (expirou ou o servidor reiniciou). */
export function sessaoCaiu() {
  void encerrarEIrParaLogin();
}
