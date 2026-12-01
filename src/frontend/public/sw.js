// Service Worker mínimo da EcoFluxo para instalabilidade PWA (Card #189).
// Segurança (RNF06): nunca armazena em cache respostas de /api/*, sessões ou páginas autenticadas.
const CACHE_ESTATICO = 'ecofluxo-estatico-v1';
const ATIVOS_BASE = ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_ESTATICO)
      .then((cache) => cache.addAll(ATIVOS_BASE))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(
        chaves.filter((c) => c !== CACHE_ESTATICO).map((c) => caches.delete(c)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Nunca intercepta a API nem o fluxo de eventos em tempo real (SSE) nem páginas HTML autenticadas.
  if (url.pathname.startsWith('/api/') || request.mode === 'navigate') return;

  // Apenas recursos estáticos públicos ou bundles imutáveis do Next.js.
  const estatico = url.pathname.startsWith('/_next/static/') || ATIVOS_BASE.includes(url.pathname);
  if (!estatico) return;

  event.respondWith(
    caches.match(request).then((emCache) => emCache || fetch(request).then((resposta) => {
      if (resposta.ok) {
        const copia = resposta.clone();
        caches.open(CACHE_ESTATICO).then((cache) => cache.put(request, copia)).catch(() => undefined);
      }
      return resposta;
    })),
  );
});
