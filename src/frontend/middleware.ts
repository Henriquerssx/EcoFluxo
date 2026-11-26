// Antes de cada página: sem sessão, vai para o login; com sessão, cada perfil só abre as telas dele
// (as outras mostram "Acesso negado"). A API confere a sessão de novo em toda chamada de dados.
import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_SESSAO, PUBLICAS, inicioDo, perfilDoCookie, podeAcessar } from './lib/acesso';

/** Respostas das páginas de login e senha não ficam em cache nem são indexadas. */
function semCache(res: NextResponse) {
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const perfil = perfilDoCookie(req.cookies.get(COOKIE_SESSAO)?.value);

  if ((PUBLICAS as readonly string[]).includes(pathname)) {
    // Já logado: o login volta para a tela inicial do perfil. ?sair força o formulário (sessão recusada pela API).
    if (pathname === '/login' && perfil && !req.nextUrl.searchParams.has('sair')) return NextResponse.redirect(new URL(inicioDo(perfil), req.url));
    return semCache(NextResponse.next());
  }
  if (!perfil) {
    const destino = new URL('/login', req.url);
    if (pathname !== '/') destino.searchParams.set('volta', pathname + search);
    return NextResponse.redirect(destino);
  }
  if (pathname === '/acesso-negado' || podeAcessar(perfil, pathname)) return NextResponse.next();
  // Rota de outro perfil: mesma URL, página de acesso negado (HTTP 403).
  return NextResponse.rewrite(new URL('/acesso-negado', req.url), { status: 403 });
}

export const config = {
  // Páginas apenas: a API (/api), os arquivos do Next e os arquivos estáticos passam direto.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)'],
};
