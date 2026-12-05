import type { NextConfig } from 'next';

const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://127.0.0.1:3000').trim().replace(/\/+$/, '');
const DEV = process.env.NODE_ENV !== 'production';

// Política de segurança de conteúdo (CSP): a página só carrega código, dados e mídia da própria
// plataforma, e as fontes do Google Fonts. Nenhum outro site pode exibir o painel num iframe.
// O Next injeta scripts inline na hidratação, por isso 'unsafe-inline' em script-src; em
// desenvolvimento, o recarregamento automático também precisa de 'unsafe-eval'.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (DEV ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "media-src 'self' blob: data:",
  "connect-src 'self'" + (DEV ? ' ws: wss:' : ''),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const CABECALHOS = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // A Luna usa o microfone (só desta origem); câmera, localização e pagamentos ficam bloqueados.
  { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=(), payment=(), usb=()' },
  // Só vale atrás de HTTPS: o navegador passa a usar sempre HTTPS por 2 anos.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // No Docker multi-stage (NEXT_OUTPUT=standalone), gera servidor enxuto sem devDependencies.
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' as const } : {}),
  // Sem compressão: o fluxo de eventos em tempo real (/api/eventos) precisa chegar sem buffer.
  compress: false,
  poweredByHeader: false,
  // Raiz do projeto do frontend (evita o Next procurar lockfiles nas pastas de cima).
  outputFileTracingRoot: __dirname,
  // O navegador fala só com a plataforma: /api/* é repassado ao backend (src/backend).
  async rewrites() {
    return [{ source: '/api/:caminho*', destination: BACKEND_URL + '/api/:caminho*' }];
  },
  async headers() {
    return [
      { source: '/:caminho*', headers: CABECALHOS },
      // PWA: o navegador sempre confere se há versão nova do service worker e do manifest.
      { source: '/sw.js', headers: [
        { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        { key: 'Service-Worker-Allowed', value: '/' },
        { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
      ] },
      { source: '/manifest.webmanifest', headers: [
        { key: 'Cache-Control', value: 'no-cache' },
        { key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
      ] },
    ];
  },
};

export default nextConfig;
