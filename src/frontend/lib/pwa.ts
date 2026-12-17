'use client';
// PWA do EcoFluxo (SP04), lado da página (o service worker fica em public/sw.js). Modelo do
// pwa-capataz.js e do contrato de conectividade do mobile-app.js do PecSync:
//   - registra o service worker uma vez só (chamar de novo não duplica: o navegador devolve o mesmo);
//   - informa quem está com a sessão aberta (o SW guarda as telas do perfil e não mistura dados de
//     usuários num aparelho compartilhado);
//   - conexão real: navigator.onLine só diz se há rede, não se a plataforma responde (Wi-Fi sem
//     internet, servidor fora). Uma sondagem em /api/saude confirma: a cada 20 s online e a cada 3 s
//     offline, como no PecSync, e também ao voltar para a aba;
//   - estados mostrados ao usuário: Offline, Sincronizando, Envios pendentes (com "Sincronizar agora"),
//     erro de envio e a confirmação Conectado / Sincronizado;
//   - apaga os dados salvos ao sair.
// Os componentes leem o estado com usePwa() e ouvem 'ecofluxo:atualizar' para recarregar os dados
// sozinhos quando a conexão volta ou a fila é enviada (sem recarregar a página).
import { useSyncExternalStore } from 'react';
import { requisitar } from './http';

export interface AcaoPendente { alertaId: string; acao: 'atendimento' | 'resolver'; criadoEm: string }
/** Confirmação rápida mostrada por alguns segundos depois de reconectar ou de enviar a fila. */
export interface Confirmacao { tipo: 'conectado' | 'sincronizado'; enviadas: number; n: number }
export interface EstadoPwa {
  online: boolean;
  pendentes: number;
  acoes: AcaoPendente[];
  sincronizando: boolean;
  erro: string | null;
  confirmacao: Confirmacao | null;
  podeInstalar: boolean;
}

const PREFIXO_DADOS = 'ecofluxo-dados-';
const SONDAGEM_ONLINE_MS = 20000;
const SONDAGEM_OFFLINE_MS = 3000;
const CONFIRMACAO_MS = 4000;
let estado: EstadoPwa = { online: true, pendentes: 0, acoes: [], sincronizando: false, erro: null, confirmacao: null, podeInstalar: false };
const ouvintes = new Set<() => void>();
const mudar = (parcial: Partial<EstadoPwa>) => { estado = { ...estado, ...parcial }; ouvintes.forEach((f) => f()); };

export function usePwa(): EstadoPwa {
  return useSyncExternalStore(
    (f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    () => estado,
    () => estado,
  );
}

const temSW = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

// Registro em andamento (primeira visita): as mensagens esperam por ele, senão o aviso de quem entrou
// se perderia e a sessão não ficaria salva para abrir offline.
let registrando: Promise<ServiceWorkerRegistration | undefined> | null = null;

/**
 * Mensagem para o service worker. Espera o registro em andamento e o worker ativo. Sem registro
 * nenhum (navegador sem suporte ou falha no registro), não espera: navigator.serviceWorker.ready nunca
 * terminaria. limiteMs limita a espera (o Sair não pode travar).
 */
async function mensagem(msg: object, limiteMs?: number) {
  if (!temSW()) return;
  try {
    const sw = navigator.serviceWorker;
    if (!sw.controller) {
      const reg = (registrando ? await registrando : undefined) ?? (await sw.getRegistration());
      if (!reg) return;
    }
    const pronto = limiteMs ? Promise.race([sw.ready, new Promise<null>((ok) => setTimeout(() => ok(null), limiteMs))]) : sw.ready;
    const reg = await pronto;
    (sw.controller ?? reg?.active)?.postMessage(msg);
  } catch { /* sem service worker: a plataforma segue funcionando online */ }
}

/** Pede aos componentes que recarreguem os dados (conexão de volta ou fila enviada), uma vez a cada 2 s. */
let ultimaAtualizacao = 0;
const pedirAtualizacao = () => {
  if (Date.now() - ultimaAtualizacao < 2000) return;
  ultimaAtualizacao = Date.now();
  window.dispatchEvent(new Event('ecofluxo:atualizar'));
};

let timerConfirmacao: ReturnType<typeof setTimeout> | undefined;
function confirmar(tipo: Confirmacao['tipo'], enviadas = 0) {
  clearTimeout(timerConfirmacao);
  mudar({ confirmacao: { tipo, enviadas, n: (estado.confirmacao?.n ?? 0) + 1 } });
  timerConfirmacao = setTimeout(() => mudar({ confirmacao: null }), CONFIRMACAO_MS);
}

/** Muda o estado da conexão. Ao voltar: confirma, envia a fila e atualiza os dados sem recarregar. */
function definirConexao(online: boolean) {
  const voltou = online && !estado.online;
  if (online !== estado.online) mudar({ online, ...(online ? {} : { confirmacao: null, sincronizando: false }) });
  if (voltou) {
    confirmar('conectado');
    void mensagem({ tipo: 'SINCRONIZAR' });
    pedirAtualizacao();
  }
  agendarSondagem();
}

// Sondagem real da plataforma (o /api/saude responde sem login e não passa pelo cache do SW).
let sondando: Promise<void> | null = null;
let timerSondagem: ReturnType<typeof setTimeout> | undefined;
function sondar(): Promise<void> {
  if (!navigator.onLine) { definirConexao(false); return Promise.resolve(); }
  if (!sondando) {
    sondando = requisitar('/api/saude?pwa=' + Date.now(), { cache: 'no-store', sinal: AbortSignal.timeout(1800) })
      .then((r) => definirConexao(r.status < 500))   // 5xx: o backend está fora do ar
      .catch(() => definirConexao(false))
      .finally(() => { sondando = null; });
  }
  return sondando;
}
function agendarSondagem() {
  clearTimeout(timerSondagem);
  timerSondagem = setTimeout(() => { void sondar(); }, estado.online ? SONDAGEM_ONLINE_MS : SONDAGEM_OFFLINE_MS);
}

let iniciado = false;
let usuarioInformado: string | null = null;
let pedidoInstalacao: (Event & { prompt: () => Promise<void> }) | null = null;

// O navegador pode oferecer a instalação antes de a sessão carregar: o pedido é guardado desde já.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalacao = e as typeof pedidoInstalacao; mudar({ podeInstalar: true }); });
  window.addEventListener('appinstalled', () => { pedidoInstalacao = null; mudar({ podeInstalar: false }); });
}

/** Registra o PWA (uma vez) e informa o usuário da sessão. Chamar a cada login é seguro. */
export function iniciarPwa(usuario: { id: string; perfil: string } | null) {
  if (typeof window === 'undefined') return;
  if (!iniciado) {
    iniciado = true;
    mudar({ online: navigator.onLine });
    window.addEventListener('online', () => { void sondar(); });
    window.addEventListener('offline', () => definirConexao(false));
    // Ao voltar para a aba: confere a conexão e se há versão nova do service worker.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      void sondar();
      void navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
    });
    void sondar();
    if (temSW()) {
      // Em desenvolvimento, o SW não guarda os arquivos do Next sem hash (rede primeiro).
      const url = process.env.NODE_ENV === 'production' ? '/sw.js' : '/sw.js?modo=dev';
      registrando = navigator.serviceWorker.register(url, { scope: '/', updateViaCache: 'none' })
        .then((reg) => { void reg.update().catch(() => {}); return reg; })
        .catch(() => undefined);   // navegador sem suporte ou falha: a plataforma segue online
      navigator.serviceWorker.addEventListener('message', (ev: MessageEvent) => {
        const d = ev.data ?? {};
        if (d.tipo === 'FILA') mudar({ pendentes: d.pendentes ?? 0, acoes: d.acoes ?? [] });
        if (d.tipo === 'CONEXAO') definirConexao(!!d.online && navigator.onLine);
        if (d.tipo === 'SINCRONIZANDO') mudar({ sincronizando: true });
        if (d.tipo === 'ERRO_ENVIO') mudar({ erro: d.mensagem ?? 'Não foi possível enviar uma ação salva.' });
        if (d.tipo === 'SINCRONIZADO') {
          mudar({ sincronizando: false });
          if (d.enviadas) { if (!d.restam) mudar({ erro: null }); confirmar('sincronizado', d.enviadas); pedirAtualizacao(); }
        }
      });
      // Os arquivos do Next já carregados nesta página também ficam salvos para abrir offline.
      void navigator.serviceWorker.ready.then(() => {
        const urls = performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.includes('/_next/static/'));
        void mensagem({ tipo: 'GUARDAR_ARQUIVOS', urls });
        void mensagem({ tipo: 'FILA' });
      });
      // Com ações na fila, tenta enviar de tempos em tempos enquanto estiver online.
      window.setInterval(() => { if (estado.online && estado.pendentes && !estado.sincronizando) void mensagem({ tipo: 'SINCRONIZAR' }); }, 15000);
    }
  }
  if (usuario && usuario.id !== usuarioInformado) {
    usuarioInformado = usuario.id;
    void mensagem({ tipo: 'USUARIO', usuario: { id: usuario.id, perfil: usuario.perfil } });
  }
}

export const limparErroPwa = () => mudar({ erro: null });

/** Botão "Sincronizar agora": confere a conexão e pede o envio da fila. */
export async function sincronizarAgora() {
  mudar({ erro: null });
  await sondar();
  if (estado.online) void mensagem({ tipo: 'SINCRONIZAR' });
}

/** Abre o pedido de instalação do navegador. */
export async function instalarApp() {
  if (!pedidoInstalacao) return;
  await pedidoInstalacao.prompt();
  pedidoInstalacao = null;
  mudar({ podeInstalar: false });
}

/** Ao sair: apaga os dados salvos no aparelho (a fila de ações fica, presa ao usuário que a criou). */
export async function limparDadosOffline() {
  usuarioInformado = null;
  try {
    await mensagem({ tipo: 'SAIR' }, 1500);
    if (typeof caches !== 'undefined') {
      const nomes = await caches.keys();
      await Promise.all(nomes.filter((n) => n.startsWith(PREFIXO_DADOS)).map((n) => caches.delete(n)));
    }
  } catch { /* sem cache: nada a apagar */ }
}

/** Situação mostrada na ficha enquanto a ação não foi enviada (ex.: atendimento iniciado offline). */
export function situacaoComPendentes<T extends string>(alertaId: string, situacao: T, acoes: AcaoPendente[]): T | 'CONFIRMADO' | 'RESOLVIDO' {
  const minhas = acoes.filter((a) => a.alertaId === alertaId);
  if (minhas.some((a) => a.acao === 'resolver')) return 'RESOLVIDO';
  if (minhas.some((a) => a.acao === 'atendimento') && situacao === 'PENDENTE') return 'CONFIRMADO';
  return situacao;
}
