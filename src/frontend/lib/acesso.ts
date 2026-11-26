// Controle de acesso por perfil (RF01): telas de cada perfil e a tela inicial depois do login.
// Usado pelo middleware (redireciona antes de a página carregar) e pelo painel (confere a sessão no
// backend). Quem garante o acesso de verdade é a API: cada rota de dados confere o perfil da sessão.

export type Perfil = 'gestor' | 'consultor' | 'tecnico';

export const COOKIE_SESSAO = 'ecofluxo_sessao';

/** Rotas de cada perfil; a primeira é a tela inicial. */
export const ROTAS: Record<Perfil, readonly string[]> = {
  gestor: ['/', '/ativos', '/alertas'],
  consultor: ['/indicadores', '/comparar', '/exportar'],
  tecnico: ['/campo'],
};

/** Páginas abertas sem login. */
export const PUBLICAS = ['/login', '/recuperar-senha', '/redefinir-senha'] as const;

export const inicioDo = (p: Perfil) => ROTAS[p][0];
export const podeAcessar = (p: Perfil, caminho: string) => ROTAS[p].includes(caminho.replace(/\/+$/, '') || '/');
export const ehPerfil = (v: unknown): v is Perfil => v === 'gestor' || v === 'consultor' || v === 'tecnico';

/**
 * Perfil gravado no JWT do cookie, só para escolher a página (sem conferir a assinatura, que fica com
 * o backend em toda chamada da API). Cookie expirado ou ilegível conta como sem sessão.
 */
export function perfilDoCookie(valor: string | undefined): Perfil | null {
  if (!valor) return null;
  try {
    const partes = decodeURIComponent(valor).split('.');
    if (partes.length !== 3) return null;
    const corpo = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const dados = JSON.parse(atob(corpo)) as { perfil?: unknown; exp?: unknown };
    if (typeof dados.exp !== 'number' || dados.exp * 1000 <= Date.now()) return null;
    return ehPerfil(dados.perfil) ? dados.perfil : null;
  } catch {
    return null;
  }
}
