// Controle de acesso por perfil (RF01): telas de cada perfil e a tela inicial depois do login.
// Usado pelo middleware (redireciona antes de a página carregar) e pelo painel (confere a sessão no
// backend). Quem garante o acesso de verdade é a API: cada rota de dados confere o perfil da sessão.

export type Perfil = 'gestor' | 'consultor' | 'tecnico';

export const COOKIE_SESSAO = 'ecofluxo_sessao';

/**
 * Rotas de cada perfil (Quadro 3 da documentação); a primeira é a tela inicial. Igual a
 * PAGINAS_DO_PERFIL em src/backend/models/sessao.js.
 */
export const ROTAS: Record<Perfil, readonly string[]> = {
  gestor: ['/', '/ativos', '/alertas', '/indicadores', '/comparar', '/exportar'],
  consultor: ['/indicadores', '/comparar', '/exportar'],
  tecnico: ['/campo'],
};

/** Páginas abertas sem login. */
export const PUBLICAS = ['/login', '/recuperar-senha', '/redefinir-senha'] as const;

export const inicioDo = (p: Perfil) => ROTAS[p][0];
export const podeAcessar = (p: Perfil, caminho: string) => ROTAS[p].includes(caminho.replace(/\/+$/, '') || '/');
export const ehPerfil = (v: unknown): v is Perfil => v === 'gestor' || v === 'consultor' || v === 'tecnico';

/** Base64url (JWT) para texto UTF-8: restaura o padding "=" e decodifica acentos corretamente. */
function base64urlParaTexto(b64url: string): string {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const binario = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binario, (c) => c.charCodeAt(0)));
}

/**
 * Perfil gravado no JWT do cookie, só para escolher a página. A assinatura não é conferida aqui (o
 * segredo fica só no backend): um cookie forjado abre no máximo a casca da página, porque toda chamada
 * de dados passa pela API, que confere assinatura, validade, revogação e perfil. Cookie expirado ou
 * ilegível conta como sem sessão.
 */
export function perfilDoCookie(valor: string | undefined): Perfil | null {
  if (!valor) return null;
  try {
    const partes = decodeURIComponent(valor).split('.');
    if (partes.length !== 3) return null;
    const dados = JSON.parse(base64urlParaTexto(partes[1])) as { perfil?: unknown; exp?: unknown };
    if (typeof dados.exp !== 'number' || dados.exp * 1000 <= Date.now()) return null;
    return ehPerfil(dados.perfil) ? dados.perfil : null;
  } catch {
    return null;
  }
}
