// Antes de cada página: sem sessão, vai para o login; com sessão, cada perfil só abre as telas dele
// (as outras mostram "Acesso negado"). A API confere a sessão de novo em toda chamada de dados.
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { COOKIE_SESSAO, PUBLICAS, inicioDo, perfilDoCookie, podeAcessar } from './lib/acesso';

// Mesmo endereço do repasse de /api/* (next.config.ts), gravado no build.
const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://127.0.0.1:3000').trim().replace(/\/+$/, '');

/**
 * Página de outro perfil: avisa o backend, que confere a sessão e grava ACCESS_DENIED em audit_logs
 * (RNF06), como já faz com as rotas da API. Não atrasa a resposta: corre depois dela.
 */
async function avisarAcessoNegado(req: NextRequest, sessao: string, pagina: string) {
  try {
    await fetch(BACKEND_URL + '/api/auth/acesso-negado', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: COOKIE_SESSAO + '=' + encodeURIComponent(sessao),
        origin: req.nextUrl.origin,
        'sec-fetch-site': 'same-origin',
        'user-agent': req.headers.get('user-agent') ?? '',
        ...(req.headers.get('x-forwarded-for') ? { 'x-forwarded-for': req.headers.get('x-forwarded-for') as string } : {}),
      },
      body: JSON.stringify({ pagina }),
      signal: AbortSignal.timeout(3000),
    });
  } catch { /* a auditoria não pode derrubar a página */ }
}

/** Respostas das páginas de login e senha não ficam em cache nem são indexadas. */
function semCache(res: NextResponse) {
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export function middleware(req: NextRequest, evento: NextFetchEvent) {
  const { pathname, search } = req.nextUrl;
  const sessao = req.cookies.get(COOKIE_SESSAO)?.value;
  const perfil = perfilDoCookie(sessao);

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
  if (pathname === '/acesso-negado' || pathname === '/seguranca' || podeAcessar(perfil, pathname)) return NextResponse.next();
  // Rota de outro perfil: mesma URL, página de acesso negado (HTTP 403), registrada na auditoria.
  if (sessao) evento.waitUntil(avisarAcessoNegado(req, sessao, pathname));
  return NextResponse.rewrite(new URL('/acesso-negado', req.url), { status: 403 });
}

export const config = {
  // Páginas apenas: a API (/api), os arquivos do Next e os arquivos estáticos passam direto.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)'],
};