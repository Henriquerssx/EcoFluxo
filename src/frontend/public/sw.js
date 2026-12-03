// Service worker do EcoFluxo (PWA, SP04). Modelo do PWA do PecSync, adaptado ao Next.js e à sessão por
// cookie da plataforma:
//   1. Telas: guarda a casca das telas do perfil e os arquivos do Next para abrir sem internet.
//   2. Dados: as consultas da API (GET) vão primeiro à rede; sem rede (ou com o servidor fora, 5xx),
//      volta a última resposta salva e a tela mostra "Offline" com a hora dos dados.
//   3. Ações do técnico sem internet (iniciar atendimento e registrar correção) ficam numa fila no
//      IndexedDB e são enviadas ao reconectar, com o cabeçalho Idempotency-Key: o backend não duplica.
// Caches versionados (ecofluxo-<tipo>-<versão>): ao ativar uma versão nova, as antigas são apagadas,
// sem acumular nem duplicar.
// Isolamento por conta (aparelho compartilhado):
//   - cada conta tem o próprio cache de dados (ecofluxo-dados-<versão>-<usuário>); ao trocar de conta ou
//     sair, os das outras contas são apagados;
//   - cada troca de sessão aumenta a "geração": resposta de consulta iniciada antes da troca não é salva
//     nem reaproveitada;
//   - a fila só é enviada pela conta que a criou, o envio para se a sessão mudar no meio, e o backend
//     confere a conta (cabeçalho X-EcoFluxo-Autor).

const VERSAO = 'v1';
const PREFIXO = 'ecofluxo-';
const CACHE_TELAS = PREFIXO + 'telas-' + VERSAO;
const PREFIXO_DADOS = PREFIXO + 'dados-' + VERSAO + '-';
const cacheDados = usuarioId => PREFIXO_DADOS + usuarioId;
// Em desenvolvimento (next dev) os arquivos do Next não têm hash no nome: rede primeiro também neles.
const DEV = new URL(self.location.href).searchParams.get('modo') === 'dev';
// Limite de arquivos do Next guardados (cada versão publicada traz arquivos novos): os mais antigos saem.
const MAX_ARQUIVOS = 250;
// As telas do perfil são buscadas de novo no máximo a cada 6 h (não a cada abertura, para poupar dados móveis).
const TELAS_VALIDADE_MS = 6 * 60 * 60 * 1000;

const ICONES = ['/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-32.png'];
// Telas de cada perfil (as mesmas de lib/acesso.ts); a primeira é o início.
const TELAS_DO_PERFIL = {
  gestor: ['/', '/ativos', '/alertas', '/limites', '/fechamento'],
  consultor: ['/indicadores', '/comparar', '/faturas', '/exportar'],
  tecnico: ['/campo'],
};

// Consultas da API que ficam disponíveis offline (só leitura). O fluxo de eventos (/api/eventos) e as
// perguntas à Luna não passam pelo cache.
const DADOS_OFFLINE = [
  /^\/api\/auth\/sessao$/, /^\/api\/visao-geral$/, /^\/api\/ativos$/, /^\/api\/alertas$/, /^\/api\/alertas\/[^/]+$/,
  /^\/api\/limites$/, /^\/api\/indicadores$/, /^\/api\/comparacao$/, /^\/api\/fechamentos$/, /^\/api\/sensores-agua(\/consolidado)?$/, /^\/api\/campo$/, /^\/api\/campo\/alertas\/[^/]+$/,
];
// Ações do técnico guardadas sem internet: POST /api/campo/alertas/:id/atendimento|resolver.
const ACAO_OFFLINE = /^\/api\/campo\/alertas\/([^/]+)\/(atendimento|resolver)$/;

// ─── IndexedDB: fila de ações e dados do aparelho ─────────────────────────────

const DB_NOME = 'ecofluxo-offline';
const DB_VERSAO = 1;

function abrirDB() {
  return new Promise((ok, erro) => {
    const req = indexedDB.open(DB_NOME, DB_VERSAO);
    req.onupgradeneeded = () => {
      // Chave "usuario:acao:alerta": tocar de novo no mesmo botão não duplica, e a ação de um técnico
      // nunca substitui a de outro no mesmo aparelho.
      if (!req.result.objectStoreNames.contains('acoes')) req.result.createObjectStore('acoes', { keyPath: 'chave' });
      if (!req.result.objectStoreNames.contains('meta')) req.result.createObjectStore('meta', { keyPath: 'nome' });
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => erro(req.error);
  });
}

/** Uma transação: devolve o resultado do pedido de fn, fecha a conexão e nunca fica pendente. */
async function tx(loja, modo, fn) {
  const db = await abrirDB();
  try {
    return await new Promise((ok, erro) => {
      const t = db.transaction(loja, modo);
      const pedido = fn(t.objectStore(loja));
      t.oncomplete = () => ok(pedido ? pedido.result : undefined);
      t.onerror = () => erro(t.error);
      t.onabort = () => erro(t.error ?? new Error('transação abortada'));
    });
  } finally {
    db.close();
  }
}

const listarAcoes = () => tx('acoes', 'readonly', s => s.getAll());
const lerAcao = chave => tx('acoes', 'readonly', s => s.get(chave));
const guardarAcao = item => tx('acoes', 'readwrite', s => s.put(item));
/**
 * Tira da fila só a versão que foi enviada: se a ação foi editada enquanto a anterior era enviada, a
 * edição mais recente (outra versão, mesma chave) continua salva para o próximo envio.
 */
const removerVersao = (chave, versao) => tx('acoes', 'readwrite', s => {
  const g = s.get(chave);
  g.onsuccess = () => { if (g.result && g.result.versao === versao) s.delete(chave); };
  return null;
});
const lerMeta = async nome => (await tx('meta', 'readonly', s => s.get(nome)))?.valor ?? null;
const gravarMeta = (nome, valor) => tx('meta', 'readwrite', s => s.put({ nome, valor }));

// ─── Conta da sessão e geração ────────────────────────────────────────────────

/** Conta atual do aparelho e a geração da sessão (muda a cada troca de conta ou saída). */
async function identidade() {
  return { usuario: await lerMeta('usuario'), geracao: (await lerMeta('geracao')) ?? 0 };
}
const mesmaIdentidade = (a, b) => (a.usuario?.id ?? null) === (b.usuario?.id ?? null) && a.geracao === b.geracao;

/** Apaga os caches de dados das outras contas (ou de todas, sem conta). */
async function apagarDadosDeOutros(usuarioId) {
  const nomes = await caches.keys();
  await Promise.all(nomes.filter(n => n.startsWith(PREFIXO + 'dados-') && n !== (usuarioId ? cacheDados(usuarioId) : null)).map(n => caches.delete(n)));
}

/** Define a conta da sessão. Troca de conta: nova geração e os dados das outras contas saem. */
async function definirUsuario(u) {
  const atual = await lerMeta('usuario');
  if (atual?.id === u.id) {
    if (atual.perfil !== u.perfil) await gravarMeta('usuario', { id: u.id, perfil: u.perfil });
    return false;
  }
  await gravarMeta('geracao', ((await lerMeta('geracao')) ?? 0) + 1);
  await gravarMeta('usuario', { id: u.id, perfil: u.perfil });
  await gravarMeta('anterior', u.id);
  await apagarDadosDeOutros(u.id);
  return true;
}

async function encerrarSessao() {
  await gravarMeta('geracao', ((await lerMeta('geracao')) ?? 0) + 1);
  await gravarMeta('usuario', null);
  await apagarDadosDeOutros(null);
}

// ─── Avisos para as páginas abertas ───────────────────────────────────────────

async function avisar(msg) {
  const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  janelas.forEach(c => c.postMessage(msg));
}

// Conexão real com a plataforma (o Wi-Fi pode estar ligado e o servidor fora): avisa só na mudança e,
// quando volta, envia a fila e as páginas atualizam os dados.
let conectado = null;
function conexao(online) {
  if (conectado === online) return;
  conectado = online;
  void avisar({ tipo: 'CONEXAO', online });
  if (online) void sincronizar();
}

async function avisarFila() {
  const usuario = await lerMeta('usuario');
  const acoes = (await listarAcoes()).filter(a => usuario && a.usuarioId === usuario.id);
  await avisar({ tipo: 'FILA', pendentes: acoes.length, acoes: acoes.map(a => ({ alertaId: a.alertaId, acao: a.acao, criadoEm: a.criadoEm })) });
}

// ─── Telas ────────────────────────────────────────────────────────────────────

const ehMesmaOrigem = url => url.origin === self.location.origin;
const ehEstaticoDoNext = url => url.pathname.startsWith('/_next/static/');
const ehRsc = (req, url) => req.headers.get('RSC') === '1' || url.searchParams.has('_rsc');
const ARQUIVOS_DA_PAGINA = /\/_next\/static\/[^"'\s)\\]+/g;

/** Mantém no máximo MAX_ARQUIVOS arquivos do Next no cache (os mais antigos saem primeiro). */
async function aparar(cache) {
  const arquivos = (await cache.keys()).filter(r => ehEstaticoDoNext(new URL(r.url)));
  await Promise.all(arquivos.slice(0, Math.max(0, arquivos.length - MAX_ARQUIVOS)).map(r => cache.delete(r)));
}

async function guardarTela(cache, caminho) {
  const r = await fetch(new Request(caminho, { credentials: 'same-origin', cache: 'reload', redirect: 'follow' }));
  if (!r.ok || r.redirected || r.type !== 'basic') return;
  const html = await r.clone().text();
  await cache.put(caminho, r);
  // Os arquivos do Next que essa tela usa, para ela abrir inteira sem internet.
  const arquivos = [...new Set(html.match(ARQUIVOS_DA_PAGINA) ?? [])];
  await Promise.allSettled(arquivos.map(async a => { if (!(await cache.match(a))) await cache.add(a); }));
}

async function guardarTelasDoPerfil(perfil, forcar) {
  const cache = await caches.open(CACHE_TELAS);
  // Telas de outro perfil (de quem usou o aparelho antes) não ficam: só as do perfil atual.
  const minhas = TELAS_DO_PERFIL[perfil] ?? [];
  const outras = Object.values(TELAS_DO_PERFIL).flat().filter(c => !minhas.includes(c));
  await Promise.all(outras.map(c => cache.delete(c)));
  const ultima = await lerMeta('telas');
  if (!forcar && ultima?.perfil === perfil && Date.now() - ultima.em < TELAS_VALIDADE_MS) return;
  await Promise.allSettled([
    ...ICONES.map(i => cache.add(i)), cache.add('/manifest.webmanifest'),
    ...(TELAS_DO_PERFIL[perfil] ?? []).map(c => guardarTela(cache, c)),
  ]);
  await aparar(cache);
  await gravarMeta('telas', { perfil, em: Date.now() });
}

const paginaOffline = () => new Response(
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<title>EcoFluxo · sem conexão</title><body style="margin:0;font-family:system-ui,sans-serif;background:#E9EEEF;color:#0C1C22;display:grid;place-items:center;min-height:100vh">'
  + '<main style="max-width:340px;padding:24px;text-align:center"><img src="/icons/icon-192.png" width="72" height="72" alt=""><h1 style="font-size:20px">Sem conexão</h1>'
  + '<p style="color:#44575E">Esta tela ainda não foi aberta com internet neste aparelho. Ao reconectar, a plataforma volta sozinha.</p>'
  + '<p><a href="/login" style="color:#0B4A5A">Tentar de novo</a></p></main></body></html>',
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
);

/** Tela salva para a navegação sem conexão (a mesma tela; o login de quem está com a sessão vai ao início). */
async function telaSalva(url) {
  const cache = await caches.open(CACHE_TELAS);
  const usuario = await lerMeta('usuario');
  const inicio = usuario && TELAS_DO_PERFIL[usuario.perfil]?.[0];
  const caminho = url.pathname === '/login' && inicio ? inicio : url.pathname;
  return (await cache.match(caminho)) ?? (inicio ? await cache.match(inicio) : null) ?? (await cache.match('/login')) ?? null;
}

async function navegar(req, url) {
  let r;
  try {
    r = await fetch(req);
  } catch {
    conexao(false);
    return (await telaSalva(url)) ?? paginaOffline();
  }
  // Servidor fora do ar (5xx): trata como sem conexão, com a tela salva.
  if (r.status >= 500) {
    conexao(false);
    return (await telaSalva(url)) ?? r;
  }
  conexao(true);
  if (r.ok && r.type === 'basic' && !r.redirected) {
    try { await (await caches.open(CACHE_TELAS)).put(url.pathname, r.clone()); } catch { /* cota cheia: segue sem salvar */ }
  }
  return r;
}

/**
 * Arquivos estáticos. Os do Next com hash (produção): cache primeiro, porque nunca mudam. Manifest,
 * ícones e os arquivos do Next em desenvolvimento: rede primeiro, com o cache só sem conexão.
 */
async function estatico(req, url) {
  const cache = await caches.open(CACHE_TELAS);
  const imutavel = !DEV && ehEstaticoDoNext(url);
  if (imutavel) {
    const salvo = await cache.match(req);
    if (salvo) return salvo;
  }
  let r;
  try {
    r = await fetch(req);
  } catch (err) {
    const salvo = await cache.match(req);
    if (salvo) return salvo;
    throw err;
  }
  if (r.ok && r.type === 'basic') {
    try { await cache.put(req, r.clone()); if (imutavel) await aparar(cache); } catch { /* cota cheia */ }
  }
  return r;
}

// ─── Dados da API (cache por conta) ───────────────────────────────────────────

/** Cópia salva da conta atual (nunca de outra conta). */
async function dadoSalvo(req) {
  const { usuario } = await identidade();
  if (!usuario) return null;
  const salvo = await (await caches.open(cacheDados(usuario.id))).match(req);
  if (!salvo) return null;
  const cabecalhos = new Headers(salvo.headers);
  cabecalhos.set('X-EcoFluxo-Offline', '1');
  return new Response(await salvo.blob(), { status: 200, headers: cabecalhos });
}
const semDados = () => new Response(JSON.stringify({ erro: 'Sem conexão e sem dados salvos neste aparelho.', offline: true }), { status: 503, headers: { 'Content-Type': 'application/json', 'X-EcoFluxo-Offline': '1' } });

/**
 * Salva a resposta no cache da conta, só se a sessão continua a mesma de quando a consulta começou
 * (mesma conta e mesma geração). Se a sessão trocou durante a gravação, a cópia sai.
 */
async function salvarDaConta(req, r, inicio) {
  if (!inicio.usuario) return;
  try {
    if (!mesmaIdentidade(await identidade(), inicio)) return;   // consulta de antes da troca: descarta
    const cache = await caches.open(cacheDados(inicio.usuario.id));
    await cache.put(req, r);
    if (!mesmaIdentidade(await identidade(), inicio)) await cache.delete(req);
  } catch { /* cota cheia: a resposta segue normal */ }
}

async function dados(req, url) {
  const inicio = await identidade();
  let r;
  try {
    r = await fetch(req);
  } catch {
    conexao(false);
    return (await dadoSalvo(req)) ?? semDados();
  }
  // Backend fora do ar com o Next no ar (repasse responde 5xx): também é "sem conexão".
  if (r.status >= 500) {
    conexao(false);
    return (await dadoSalvo(req)) ?? r;
  }
  conexao(true);
  if (!r.ok) return r;   // 401/403 não substituem o que estava salvo
  let alvo = inicio;
  // A própria sessão diz de quem é: se a conta mudou (login de outra pessoa), a troca vale já,
  // sem esperar o aviso da página.
  if (url.pathname === '/api/auth/sessao') {
    const u = (await r.clone().json().catch(() => null))?.usuario;
    if (u?.id) {
      if (await definirUsuario(u)) void avisarFila();
      alvo = await identidade();
    }
  }
  await salvarDaConta(req, r.clone(), alvo);
  return r;
}

// Dados que a tela precisa para abrir offline logo depois de entrar: a sessão e o principal do perfil.
const DADOS_INICIAIS = { gestor: ['/api/visao-geral'], consultor: ['/api/indicadores'], tecnico: ['/api/campo'] };
async function guardarDadosIniciais(perfil) {
  const inicio = await identidade();
  await Promise.allSettled(['/api/auth/sessao', ...(DADOS_INICIAIS[perfil] ?? [])].map(async u => {
    const r = await fetch(u, { credentials: 'same-origin', cache: 'no-store' });
    if (r.ok) await salvarDaConta(new Request(u), r, inicio);
  }));
}

// ─── Ações offline do técnico ─────────────────────────────────────────────────

async function acaoOffline(req, url, alertaId, acao) {
  const corpo = await req.clone().text();
  try {
    const r = await fetch(req);
    if (r.status < 500) { conexao(true); return r; }
    conexao(false);   // servidor fora: guarda como se estivesse sem internet
  } catch {
    conexao(false);
  }
  const usuario = await lerMeta('usuario');
  if (!usuario) {
    return new Response(JSON.stringify({ erro: 'Sem conexão. Entre de novo quando a conexão voltar.' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
  const chave = usuario.id + ':' + acao + ':' + alertaId;
  const anterior = await lerAcao(chave);
  // Mesmo conteúdo (tocar de novo no botão): mesma versão e mesma chave de idempotência.
  // Conteúdo novo (correção editada): nova versão e nova chave, para o backend aplicar a edição.
  const igual = !!anterior && anterior.corpo === corpo;
  await guardarAcao({
    chave, alertaId, acao, url: url.pathname, corpo, usuarioId: usuario.id,
    versao: igual ? anterior.versao : crypto.randomUUID(),
    idempotencia: igual ? anterior.idempotencia : (!anterior && req.headers.get('Idempotency-Key')) || crypto.randomUUID(),
    criadoEm: anterior?.criadoEm ?? new Date().toISOString(),
  });
  await avisarFila();
  try { await self.registration.sync?.register('ecofluxo-acoes'); } catch { /* sem Background Sync: a página pede ao reconectar */ }
  return new Response(JSON.stringify({ offline: true, mensagem: 'Salvo no aparelho. Será enviado quando a conexão voltar.' }), { status: 202, headers: { 'Content-Type': 'application/json' } });
}

let sincronizando = null;
/** Envia a fila (um envio por vez). Devolve quantas ações ainda ficaram para depois. */
function sincronizar() {
  if (!sincronizando) sincronizando = enviarFila().finally(() => { sincronizando = null; });
  return sincronizando;
}

async function enviarFila() {
  const inicio = await identidade();
  if (!inicio.usuario) return 0;
  // Só as ações de quem está com a sessão aberta, na ordem em que foram feitas (atendimento antes da correção).
  const acoes = (await listarAcoes()).filter(a => a.usuarioId === inicio.usuario.id)
    .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm) || (a.acao === 'atendimento' ? -1 : 1));
  if (!acoes.length) return 0;
  await avisar({ tipo: 'SINCRONIZANDO', pendentes: acoes.length });
  let enviadas = 0, restam = acoes.length;
  const recusados = new Set();   // alertas cujo atendimento foi recusado: a correção também não vai
  for (const a of acoes) {
    // A sessão mudou no meio do envio (saiu ou outra conta entrou): para e mantém o resto guardado.
    if (!mesmaIdentidade(await identidade(), inicio)) break;
    if (a.acao === 'resolver' && recusados.has(a.alertaId)) {
      await removerVersao(a.chave, a.versao); restam--;
      await avisar({ tipo: 'ERRO_ENVIO', mensagem: 'Correção não enviada: o atendimento deste alerta foi recusado.' });
      continue;
    }
    let r;
    try {
      r = await fetch(a.url, {
        method: 'POST', credentials: 'same-origin', body: a.corpo,
        // X-EcoFluxo-Autor: o backend confere se a conta da sessão é a que criou a ação.
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': a.idempotencia, 'X-EcoFluxo-Autor': a.usuarioId },
      });
    } catch {
      conexao(false);
      break;   // ainda sem conexão: a fila continua para a próxima tentativa
    }
    if (r.status === 401) { await avisar({ tipo: 'ERRO_ENVIO', mensagem: 'Sua sessão terminou. Entre de novo para enviar as ações salvas.' }); break; }
    if (r.status >= 500) { conexao(false); break; }   // servidor fora: tenta de novo depois
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      // Outra conta na sessão: a ação fica guardada para a conta que a criou.
      if (j.codigo === 'CONTA_DIFERENTE') break;
      // Recusada (ex.: outra pessoa assumiu o alerta): sai da fila e avisa, sem insistir.
      if (a.acao === 'atendimento') recusados.add(a.alertaId);
      await avisar({ tipo: 'ERRO_ENVIO', mensagem: (a.acao === 'resolver' ? 'Correção' : 'Atendimento') + ' não enviado: ' + (j.erro ?? 'recusado pela plataforma') });
    } else enviadas++;
    // Só a versão enviada sai: uma edição feita durante o envio continua na fila.
    await removerVersao(a.chave, a.versao); restam--;
  }
  const finais = (await listarAcoes()).filter(a => a.usuarioId === inicio.usuario.id).length;
  await avisarFila();
  // Fim da tentativa: as páginas tiram o "Sincronizando" e, se algo foi enviado, atualizam os dados.
  await avisar({ tipo: 'SINCRONIZADO', enviadas, restam: finais });
  return finais;
}

// ─── Ciclo de vida ────────────────────────────────────────────────────────────

self.addEventListener('install', evento => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE_TELAS);
    await Promise.allSettled([...ICONES.map(i => cache.add(i)), cache.add('/manifest.webmanifest'), guardarTela(cache, '/login')]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', evento => {
  evento.waitUntil((async () => {
    // Apaga só as versões antigas do EcoFluxo: nada se acumula nem fica duplicado. Os caches de dados
    // da versão atual são por conta (ecofluxo-dados-v1-<usuário>).
    const nomes = await caches.keys();
    await Promise.all(nomes.filter(n => n.startsWith(PREFIXO) && n !== CACHE_TELAS && !n.startsWith(PREFIXO_DADOS)).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', evento => {
  const req = evento.request;
  const url = new URL(req.url);
  if (!ehMesmaOrigem(url)) return;   // fontes e outros sites: o navegador cuida

  if (req.method === 'POST') {
    const m = ACAO_OFFLINE.exec(url.pathname);
    if (m) evento.respondWith(acaoOffline(req, url, decodeURIComponent(m[1]), m[2]));
    return;
  }
  if (req.method !== 'GET') return;
  if (url.pathname.startsWith('/api/')) {
    if (DADOS_OFFLINE.some(r => r.test(url.pathname))) evento.respondWith(dados(req, url));
    return;   // /api/eventos (tempo real), /api/saude e demais: direto à rede
  }
  if (ehRsc(req, url)) return;   // navegação interna do Next: sem rede, ele recarrega a página (que vem do cache)
  if (req.mode === 'navigate') { evento.respondWith(navegar(req, url)); return; }
  if (ehEstaticoDoNext(url) || url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') evento.respondWith(estatico(req, url));
});

// Background Sync (Chrome/Edge): envia a fila assim que o sistema detecta a conexão. Se ainda sobrar
// ação (sem rede ou servidor fora), a promessa falha e o navegador tenta de novo mais tarde.
self.addEventListener('sync', evento => {
  if (evento.tag === 'ecofluxo-acoes') evento.waitUntil(sincronizar().then(restam => { if (restam > 0) throw new Error('fila pendente'); }));
});

self.addEventListener('message', evento => {
  const d = evento.data ?? {};
  if (d.tipo === 'USUARIO' && d.usuario?.id) {
    evento.waitUntil((async () => {
      const trocou = await definirUsuario({ id: d.usuario.id, perfil: d.usuario.perfil });
      // Já salva a sessão e os dados principais: sem conexão logo depois de entrar, a tela abre.
      await guardarDadosIniciais(d.usuario.perfil);
      await avisarFila();
      await sincronizar();
      await guardarTelasDoPerfil(d.usuario.perfil, trocou);
    })());
  }
  if (d.tipo === 'GUARDAR_ARQUIVOS' && Array.isArray(d.urls)) {
    evento.waitUntil((async () => {
      const cache = await caches.open(CACHE_TELAS);
      const proprios = d.urls.map(u => new URL(u, self.location.origin)).filter(u => ehMesmaOrigem(u) && ehEstaticoDoNext(u));
      await Promise.allSettled(proprios.map(async u => { if (!(await cache.match(u.pathname + u.search))) await cache.add(u.pathname + u.search); }));
      await aparar(cache);
    })());
  }
  if (d.tipo === 'SAIR') evento.waitUntil(encerrarSessao());
  if (d.tipo === 'SINCRONIZAR') evento.waitUntil(sincronizar());
  // A página acabou de abrir e pede o estado: a fila e a conexão (a falha pode ter sido percebida
  // antes de ela começar a ouvir os avisos).
  if (d.tipo === 'FILA') evento.waitUntil((async () => { if (conectado !== null) await avisar({ tipo: 'CONEXAO', online: conectado }); await avisarFila(); })());
});
