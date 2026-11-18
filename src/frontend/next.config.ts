import type { NextConfig } from 'next';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://127.0.0.1:3000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Sem compressão: o fluxo de eventos em tempo real (/api/eventos) precisa chegar sem buffer.
  compress: false,
  poweredByHeader: false,
  // Raiz do projeto do frontend (evita o Next procurar lockfiles nas pastas de cima).
  outputFileTracingRoot: __dirname,
  // O navegador fala só com a plataforma: /api/* é repassado ao backend (src/backend).
  async rewrites() {
    return [{ source: '/api/:caminho*', destination: BACKEND_URL + '/api/:caminho*' }];
  },
};

export default nextConfig;
