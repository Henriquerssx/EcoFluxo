'use client';
// EcoFluxo · painel (identidade e interação do protótipo HydroVolt), com login e visão por perfil
// (RF01, Quadro 3 da documentação):
// - Gestor(a) de facilities: Visão geral, Ativos (com avisos para os técnicos), Central de alertas e
//   Limites de alerta;
// - Consultor(a) de sustentabilidade ESG: Indicadores de consumo, Comparar edifícios e Exportar dados;
// - Técnico(a) de manutenção: app de campo (Início, Alertas, Ficha do equipamento e Conta).
// O ESP32 (ou o MQTTX Web) publica no broker EMQX Cloud, o backend grava no Supabase e o painel lê do
// banco pela API, que confere a sessão e o perfil em toda chamada. O painel se atualiza pelos eventos
// de /api/eventos. Nesta etapa há um único edifício, o da bancada.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { Alertas, Ativos, Campo, Indicadores, VisaoGeral as Dados } from '@/lib/tipos';
import { VAZIO, buscarAlertas, buscarAtivos, buscarCampo, buscarIndicadores, buscarVisaoGeral } from '@/lib/api';
import { haQuanto } from '@/lib/formato';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { carregarSessao, primeiroNome, sair, sessaoCaiu, useSessaoSemConexao, useUsuario } from '@/lib/sessao';
import { podeAcessar, type Perfil } from '@/lib/acesso';
import { preferencias, usePreferencias } from '@/lib/preferencias';
import { Icone, Pulso, useIndicador } from './ui';
import { VisaoGeral, type Destino, type EstadoVisao } from './VisaoGeral';
import { TelaFechamento } from './Fechamento';
import { TelaFaturas } from './Faturas';
import { TelaAtivos } from './Ativos';
import { FormAviso } from './Avisos';
import { TelaAlertas } from './Alertas';
import { TelaExportar, TelaIndicadores } from './Indicadores';
import { TelaCampo, secaoDo, tituloCurto, type AbaCampo } from './Campo';
import { TelaLimites } from './Limites';
import { TelaComparar } from './Comparar';
import { SeletorIdioma } from './SeletorIdioma';
import { AcessoNegado } from './AcessoNegado';
import { LunaAvatar } from './luna/Avatar';
import { LunaConversa, type PedidoLuna } from './luna/Conversa';
import type { AcaoLuna } from '@/lib/luna';
import { IntroLuna } from './luna/Intro';
import { iniciarPwa, instalarApp, limparErroPwa, sincronizarAgora, situacaoComPendentes, usePwa, type EstadoPwa } from '@/lib/pwa';

/** Nome do edifício quando o banco ainda não respondeu. */
const EDIFICIO_PADRAO = 'Bancada de testes';

/** Aviso de alerta na tela: nível com cor, ícone e palavra; dura mais quanto mais grave. */
type NivelToast = 'critico' | 'atencao' | 'aviso';
type AlertaToast = { id: string | null; nivel: NivelToast; rotulo: string; titulo: string; ativo: string; n: number };
const DURACAO_TOAST: Record<NivelToast, number> = { critico: 15000, atencao: 10000, aviso: 8000 };
const PESO_TOAST: Record<NivelToast, number> = { critico: 3, atencao: 2, aviso: 1 };

/**
 * Sessão que não carregou sem conexão (por exemplo, logo depois de entrar, antes de a sessão ficar
 * salva no aparelho): em vez da tela em branco, avisa e tenta de novo sozinha a cada 3 s e ao voltar a
 * rede; com a sessão de volta, a plataforma abre sem recarregar.
 */
function SemConexaoInicial() {
  useEffect(() => {
    const tentar = () => { void carregarSessao(); };
    const t = window.setInterval(tentar, 3000);
    window.addEventListener('online', tentar);
    return () => { window.clearInterval(t); window.removeEventListener('online', tentar); };
  }, []);
  return (
    <div id="app" className="app sem-conexao-inicial">
      <main className="sci" role="status">
        <Pulso />
        <h1>Sem conexão</h1>
        <p>Não foi possível abrir a plataforma agora. Assim que a conexão voltar, ela abre sozinha.</p>
        <button className="btn btn--accent" onClick={() => void carregarSessao()}><Icone n="refresh" cls="sm" />Tentar agora</button>
      </main>
    </div>
  );
}

/** Status da conexão sempre visível no cabeçalho (como o "Online/Offline" do PecSync). */
function StatusRede({ pwa }: { pwa: EstadoPwa }) {
  const txt = !pwa.online ? 'Offline' : pwa.sincronizando ? 'Sincronizando' : 'Online';
  return (
    <span className={'rede rede--' + (!pwa.online ? 'off' : pwa.sincronizando ? 'sync' : 'on')} role="status" aria-label={'Status da conexão: ' + txt}>
      <i aria-hidden="true" /><span className="rede-txt">{txt}</span>
    </span>
  );
}

/**
 * Faixa de sincronização (PWA), com os estados do PecSync: aparece só quando pede atenção.
 * - Offline: dados salvos com a hora e as ações que aguardam conexão;
 * - Sincronizando: enviando as ações salvas;
 * - Envios pendentes: online com ações na fila, com "Sincronizar agora" (e o erro, se houver);
 * - Erro de envio: uma ação recusada pela plataforma;
 * - Conectado / Sincronizado: confirmação rápida ao reconectar ou depois de enviar a fila.
 */
function AvisoConexao({ pwa, atualizadoEm }: { pwa: EstadoPwa; atualizadoEm: string | null }) {
  const hora = atualizadoEm ? new Date(atualizadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;
  const n = pwa.pendentes;
  const acoes = n + (n === 1 ? ' ação salva' : ' ações salvas') + ' no aparelho';
  if (!pwa.online) {
    return (
      <div className="conexao conexao--off" role="status">
        <Icone n="off" cls="sm" />
        <div className="conexao-tx">
          <b>Sem conexão</b>
          <span>{hora ? 'Dados de ' + hora + '.' : 'Sem dados salvos neste aparelho.'}</span>
          {n ? <span>{n === 1 ? '1 ação aguarda conexão para sincronizar.' : n + ' ações aguardam conexão para sincronizar.'}</span> : null}
        </div>
      </div>
    );
  }
  if (pwa.sincronizando) {
    return (
      <div className="conexao conexao--sync" role="status">
        <Icone n="refresh" cls="sm" />
        <div className="conexao-tx"><b>Sincronizando</b><span>{'Enviando ' + acoes + '…'}</span></div>
      </div>
    );
  }
  if (n) {
    return (
      <div className={'conexao conexao--pend' + (pwa.erro ? ' conexao--erro' : '')} role="status">
        <Icone n={pwa.erro ? 'tri' : 'clock'} cls="sm" />
        <div className="conexao-tx">
          <b>Envios pendentes</b>
          <span>{pwa.erro ?? (n === 1 ? '1 ação ainda precisa ser enviada.' : n + ' ações ainda precisam ser enviadas.')}</span>
        </div>
        <button className="btn btn--sm btn--accent conexao-btn" onClick={() => void sincronizarAgora()}><Icone n="refresh" cls="sm" />Sincronizar agora</button>
      </div>
    );
  }
  if (pwa.erro) {
    return (
      <div className="conexao conexao--erro" role="alert">
        <Icone n="tri" cls="sm" /><div className="conexao-tx"><b>Envio recusado</b><span>{pwa.erro}</span></div>
        <button className="conexao-x" aria-label="Fechar o aviso" onClick={limparErroPwa}><Icone n="x" cls="xs" /></button>
      </div>
    );
  }
  if (pwa.confirmacao) {
    const c = pwa.confirmacao;
    return (
      <div className="conexao conexao--ok" role="status" key={c.n}>
        <Icone n="check" cls="sm" />
        <div className="conexao-tx">
          <b>{c.tipo === 'sincronizado' ? 'Sincronizado' : 'Conectado'}</b>
          <span>{c.tipo === 'sincronizado' ? (c.enviadas === 1 ? '1 ação enviada. Dados atualizados.' : c.enviadas + ' ações enviadas. Dados atualizados.') : 'Dados atualizados.'}</span>
        </div>
      </div>
    );
  }
  return null;
}

export type Tela = 'visao' | 'ativos' | 'alertas' | 'limites' | 'fechamento' | 'indicadores' | 'comparar' | 'faturas' | 'exportar' | 'campo';
const ROTA: Record<Tela, string> = { visao: '/', ativos: '/ativos', alertas: '/alertas', limites: '/limites', fechamento: '/fechamento', indicadores: '/indicadores', comparar: '/comparar', faturas: '/faturas', exportar: '/exportar', campo: '/campo' };
const telaDaRota = (caminho: string): Tela => (Object.entries(ROTA).find(([, r]) => r !== '/' && caminho.startsWith(r))?.[0] as Tela | undefined) ?? 'visao';
/** Abas de cada perfil, na ordem do cabeçalho. O técnico navega entre as telas do app de campo. */
const ABAS: Record<Perfil, [string, string][]> = {
  gestor: [['visao', 'Visão geral'], ['ativos', 'Ativos'], ['alertas', 'Alertas'], ['limites', 'Limites']],
  consultor: [['indicadores', 'Indicadores'], ['comparar', 'Comparar edifícios'], ['faturas', 'Validar fatura'], ['exportar', 'Exportar dados']],
  tecnico: [['inicio', 'Início'], ['alertas', 'Alertas'], ['conta', 'Conta']],
};

/** Tela do app de campo na URL: /campo, /campo?tela=alertas|conta ou /campo?alerta=<id>. */
function lerCampo(): { aba: AbaCampo; alerta: string | null } {
  if (typeof location === 'undefined') return { aba: 'inicio', alerta: null };
  const q = new URLSearchParams(location.search), t = q.get('tela'), alerta = q.get('alerta');
  return { aba: alerta ? 'alertas' : t === 'alertas' || t === 'conta' ? t : 'inicio', alerta };
}

const estilo = (i: number) => ({ '--i': i }) as CSSProperties;

const rolarAte = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

function Abas({ perfil, atual, contagem, ir }: { perfil: Perfil; atual: string; contagem: Record<string, number | undefined>; ir: (id: string) => void }) {
  const ref = useIndicador<HTMLElement>('tabs');
  return (
    <nav className="tabs" data-key="tabs" aria-label="Principal" ref={ref}>
      {ABAS[perfil].map(([t, rotulo]) => (
        <button key={t} className={atual === t ? 'on' : undefined} aria-current={atual === t ? 'page' : undefined} onClick={() => ir(t)}>
          {rotulo}{contagem[t] ? <span className="cnt">{contagem[t]}</span> : null}
        </button>
      ))}
      <span className="ind" />
    </nav>
  );
}

export default function Painel({ inicial = 'visao' }: { inicial?: Tela }) {
  const usuario = useUsuario();
  const perfil = usuario?.perfil ?? null;
  const [tela, setTela] = useState<Tela>(inicial);
  const [ativosD, setAtivosD] = useState<Ativos | null>(null);
  const [avisoAberto, setAvisoAberto] = useState(false);
  const [alertasD, setAlertasD] = useState<Alertas | null>(null);
  const [indD, setIndD] = useState<Indicadores | null>(null);
  const [campoD, setCampoD] = useState<Campo | null>(null);
  const [D, setD] = useState<Dados>(VAZIO);
  const [recebido, setRecebido] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [visao, setVisao] = useState<EstadoVisao>({ tabela: false, heat: '7', gauge: 'all', todosAlertas: false, todosAtivos: false, todasMedicoes: false });
  const [menu, setMenu] = useState(false);
  const [sino, setSino] = useState(false);
  const [alertaSel, setAlertaSel] = useState<string | null>(null);
  const [lateral, setLateral] = useState(false);
  const [busca, setBusca] = useState(false);
  const [boot, setBoot] = useState(true);
  const [anim, setAnim] = useState(true);
  const [gatilho, setGatilho] = useState(0);
  const [toast, setToast] = useState<{ msg: string; n: number } | null>(null);
  const [alertaToast, setAlertaToast] = useState<AlertaToast | null>(null);
  const [lunaAberta, setLunaAberta] = useState(false);
  const [campoNav, setCampoNav] = useState<{ aba: AbaCampo; alerta: string | null }>({ aba: 'inicio', alerta: null });
  const [versao, setVersao] = useState(0); // muda a cada leitura nova ou "Atualizar agora" (Comparar recarrega)
  const [pedido, setPedido] = useState<PedidoLuna | null>(null);

  const ref = useRef({ carregando: false, primeira: true, ultima: 0, tela: inicial });
  ref.current.tela = tela;
  const mainRef = useRef<HTMLElement>(null);
  const buscaRef = useRef<HTMLInputElement>(null);
  const timers = useRef<{ anim?: ReturnType<typeof setTimeout>; toast?: ReturnType<typeof setTimeout>; recarga?: ReturnType<typeof setTimeout>; alerta?: ReturnType<typeof setTimeout> }>({});

  // Sessão: quem está logado define as abas, os dados e o que a Luna pode consultar.
  useEffect(() => { void carregarSessao(); }, []);
  // PWA: registra o service worker uma vez e informa o usuário (telas do perfil salvas para offline).
  const pwa = usePwa();
  useEffect(() => { if (usuario) iniciarPwa({ id: usuario.id, perfil: usuario.perfil }); }, [usuario]);
  const semConexaoInicial = useSessaoSemConexao();
  // Ações do técnico salvas no aparelho: a lista, o Início e os contadores já mostram o novo estado.
  const campoVis = useMemo(() => (campoD && pwa.acoes.length
    ? { ...campoD, alertas: campoD.alertas.map((a) => ({ ...a, situacao: situacaoComPendentes(a.id, a.situacao, pwa.acoes) })) }
    : campoD), [campoD, pwa.acoes]);

  const aviso = useCallback((msg: string) => {
    clearTimeout(timers.current.toast);
    setToast((t) => ({ msg, n: (t?.n ?? 0) + 1 }));
    timers.current.toast = setTimeout(() => setToast(null), 3800);
  }, []);

  // Alerta ou aviso novo na tela: fica mais tempo quanto mais grave e não é coberto por um menos grave.
  const fecharAlertaToast = useCallback(() => { clearTimeout(timers.current.alerta); setAlertaToast(null); }, []);
  const agendarAlertaToast = useCallback((nivel: NivelToast, ms = DURACAO_TOAST[nivel]) => {
    clearTimeout(timers.current.alerta);
    timers.current.alerta = setTimeout(() => setAlertaToast(null), ms);
  }, []);
  const mostrarAlerta = useCallback((novo: Omit<AlertaToast, 'n'>) => {
    setAlertaToast((atual) => {
      if (atual && PESO_TOAST[atual.nivel] > PESO_TOAST[novo.nivel]) return atual;
      return { ...novo, n: (atual?.n ?? 0) + 1 };
    });
  }, []);
  useEffect(() => { if (alertaToast) agendarAlertaToast(alertaToast.nivel); }, [alertaToast, agendarAlertaToast]);

  // Entrada dos cards: tira a classe .anim e devolve no quadro seguinte, para as animações recomeçarem.
  const animar = useCallback(() => {
    setGatilho((g) => g + 1);
    setAnim(false);
    requestAnimationFrame(() => setAnim(true));
    clearTimeout(timers.current.anim);
    timers.current.anim = setTimeout(() => setAnim(false), 1800);
  }, []);
  useEffect(() => { timers.current.anim = setTimeout(() => setAnim(false), 1800); }, []);

  // Dados principais do perfil: Visão geral (gestor), indicadores (consultor) ou fila de campo (técnico).
  const carregar = useCallback(async (comAnimacao: boolean) => {
    if (!perfil || ref.current.carregando) return;
    ref.current.carregando = true; setCarregando(true);
    if (perfil === 'gestor') setD((await buscarVisaoGeral()) ?? VAZIO);
    else if (perfil === 'consultor') setIndD(await buscarIndicadores());
    else setCampoD(await buscarCampo());
    const primeira = ref.current.primeira;
    ref.current.primeira = false;
    setRecebido(true);
    if (primeira || comAnimacao) animar();
    ref.current.carregando = false; setCarregando(false);
  }, [perfil, animar]);

  // Dados das outras telas do gestor: Ativos e Central de alertas.
  const carregarTela = useCallback(async (t: Tela) => {
    if (perfil !== 'gestor') return;
    if (t === 'ativos') setAtivosD(await buscarAtivos());
    else if (t === 'alertas') setAlertasD(await buscarAlertas());
  }, [perfil]);
  useEffect(() => { void carregarTela(tela); }, [tela, carregarTela]);

  // Voltar e avançar do navegador trocam a tela.
  useEffect(() => {
    const f = () => { setTela(telaDaRota(location.pathname)); setCampoNav(lerCampo()); };
    setCampoNav(lerCampo());
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);

  // Primeira carga, eventos ao vivo (SSE) e recargas de reserva, depois de conhecer o perfil.
  useEffect(() => {
    if (!perfil) return;
    if (location.hash === '#luna') setLunaAberta(true);
    void carregar(true);
    const agendar = () => {
      clearTimeout(timers.current.recarga);
      timers.current.recarga = setTimeout(() => { ref.current.ultima = Date.now(); setVersao((v) => v + 1); void carregar(false); void carregarTela(ref.current.tela); }, Math.max(1500, 5000 - (Date.now() - ref.current.ultima)));
    };
    // Eventos ao vivo. Se a conexão cair, confere a sessão: 401 leva ao login (sem reconectar em
    // loop); com sessão válida, reabre em 10 s se o navegador tiver desistido.
    let es: EventSource | null = null;
    let vivo = true;
    let reabrir: ReturnType<typeof setTimeout> | undefined;
    const abrir = () => {
      if (!vivo || !window.EventSource) return;
      es = new EventSource('/api/eventos');
      // sensor_agua: troca de sensor ou sensor de água aguardando identificação (#218).
      // luz_alerta: comando manual da luz de alerta (CT56), para a tela de outro gestor aberto se atualizar.
      ['telemetria', 'status', 'sensor_agua', 'luz_alerta'].forEach((t) => es?.addEventListener(t, agendar));
      // botao: toque no botão da bancada. Não recarrega as telas: só repassa ao cartão do aparelho
      // (LuzAlerta), que mostra o último toque na hora.
      es.addEventListener('botao', (e) => {
        try { window.dispatchEvent(new CustomEvent('ecofluxo:botao', { detail: JSON.parse((e as MessageEvent).data) })); } catch { /* evento sem dados */ }
      });
      // Alerta novo ou mudança de situação: recarrega na hora, sem a espera das leituras (RNF02).
      es.addEventListener('alerta', () => { clearTimeout(timers.current.recarga); ref.current.ultima = Date.now(); setVersao((v) => v + 1); void carregar(false); void carregarTela(ref.current.tela); });
      // Notificação na tela: alerta novo, escalonado ou aviso da gestão (o backend só manda ao gestor e
      // ao técnico do prédio).
      es.addEventListener('alerta', (e) => {
        try {
          const a = JSON.parse((e as MessageEvent).data) as { id?: string; evento?: string; tipo?: string; severidade?: string; titulo?: string; ativo?: string };
          if (!a.titulo || !a.evento || a.evento === 'resolvido') return;
          const subiu = a.evento === 'escalonado' || a.evento === 'agravado';
          const nivel: NivelToast = subiu || a.severidade === 'Crítico' ? 'critico' : a.tipo === 'aviso' ? 'aviso' : 'atencao';
          const rotulo = subiu ? 'Subiu para Crítico' : nivel === 'critico' ? (a.tipo === 'aviso' ? 'Aviso crítico' : 'Alerta crítico') : nivel === 'aviso' ? 'Aviso' : 'Alerta de atenção';
          // Título curto: sem o código do dispositivo entre parênteses (o ativo já diz onde é).
          mostrarAlerta({ id: a.id ?? null, nivel, rotulo, titulo: a.titulo.replace(/\s*\([^)]*\)\s*$/, ''), ativo: a.ativo ?? '' });
        } catch { /* evento sem dados */ }
      });
      es.onerror = () => {
        void fetch('/api/auth/sessao', { cache: 'no-store' }).then((r) => {
          if (r.status === 401) { es?.close(); sessaoCaiu(); return; }
          if (es?.readyState === EventSource.CLOSED) { clearTimeout(reabrir); reabrir = setTimeout(abrir, 10000); }
        }, () => { /* sem rede: o navegador tenta de novo */ });
      };
    };
    abrir();
    const c = setInterval(() => { void carregar(false); void carregarTela(ref.current.tela); }, 60000); // reserva, caso o fluxo de eventos caia
    return () => { vivo = false; es?.close(); clearTimeout(reabrir); clearInterval(c); clearTimeout(timers.current.recarga); };
  }, [perfil, carregar, carregarTela]);

  // Conexão de volta ou ações offline enviadas: atualiza os dados sozinho, sem recarregar a página.
  useEffect(() => {
    const atualizar = () => { clearTimeout(timers.current.recarga); ref.current.ultima = Date.now(); setVersao((v) => v + 1); void carregar(false); void carregarTela(ref.current.tela); };
    window.addEventListener('ecofluxo:atualizar', atualizar);
    return () => window.removeEventListener('ecofluxo:atualizar', atualizar);
  }, [carregar, carregarTela]);

  // Tira a classe .boot 1,6 s depois da primeira resposta.
  useEffect(() => {
    if (!recebido || !boot) return;
    const t = setTimeout(() => setBoot(false), 1600);
    return () => clearTimeout(t);
  }, [recebido, boot]);

  // Ordem de entrada de cada card (--i), como no original.
  useLayoutEffect(() => {
    mainRef.current?.querySelectorAll<HTMLElement>('.card,.banner').forEach((c, i) => c.style.setProperty('--i', String(Math.min(i, 12))));
  });

  // Fecha a lista do sino ao clicar fora dela ou com Esc.
  useEffect(() => {
    if (!sino) return;
    const f = (e: MouseEvent) => { const t = e.target as Element; if (!t.closest('.sino-menu') && !t.closest('.ib-sino')) setSino(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setSino(false); };
    document.addEventListener('click', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('click', f); document.removeEventListener('keydown', k); };
  }, [sino]);

  // Fecha o menu do perfil ao clicar fora dele.
  useEffect(() => {
    if (!menu) return;
    const f = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest('.menu') || t.closest('header .avatar')) return;
      setMenu(false);
    };
    document.addEventListener('click', f);
    return () => document.removeEventListener('click', f);
  }, [menu]);

  // Esc fecha, na ordem: menu, menu lateral e busca (a Luna cuida do próprio Esc).
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || lunaAberta) return;
      if (menu) setMenu(false); else if (lateral) setLateral(false); else if (busca) setBusca(false);
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [menu, lateral, busca, lunaAberta]);

  // Dica do mapa de ocorrências e olhar da Luna seguindo o cursor.
  useEffect(() => {
    let tip: HTMLDivElement | null = null;
    const over = (e: MouseEvent) => {
      const t = (e.target as Element).closest<HTMLElement>('[data-tip]');
      if (tip) { tip.remove(); tip = null; }
      if (!t || !t.dataset.tip) return;
      const r = t.getBoundingClientRect();
      tip = document.createElement('div'); tip.className = 'ctip'; tip.textContent = t.dataset.tip;
      tip.style.left = r.left + r.width / 2 + 'px'; tip.style.top = r.top + 'px';
      document.body.appendChild(tip);
    };
    let olhar = 0;
    const move = (e: PointerEvent) => {
      if (olhar || !preferencias().seguirCursor) return;
      olhar = requestAnimationFrame(() => {
        olhar = 0;
        document.querySelectorAll<HTMLElement>('.luna').forEach((l) => {
          const r = l.getBoundingClientRect(), s = r.width || 1;
          const dx = e.clientX - (r.left + s / 2), dy = e.clientY - (r.top + s / 2), dist = Math.hypot(dx, dy) || 1, m = Math.min(1, dist / 400) * s * 0.06;
          l.style.setProperty('--lx', ((dx / dist) * m).toFixed(2) + 'px');
          l.style.setProperty('--ly', ((dy / dist) * m).toFixed(2) + 'px');
        });
      });
    };
    document.addEventListener('mouseover', over);
    document.addEventListener('pointermove', move);
    return () => { document.removeEventListener('mouseover', over); document.removeEventListener('pointermove', move); tip?.remove(); };
  }, []);

  // Com "Seguir o cursor" desligado nos ajustes da Luna, os olhos voltam para o centro.
  const { seguirCursor } = usePreferencias();
  useEffect(() => {
    if (seguirCursor) return;
    document.querySelectorAll<HTMLElement>('.luna').forEach((l) => { l.style.removeProperty('--lx'); l.style.removeProperty('--ly'); });
  }, [seguirCursor]);

  useEffect(() => { if (busca) buscaRef.current?.focus(); }, [busca]);

  const abrirLuna = useCallback((q?: string) => { setLunaAberta(true); setLateral(false); setPedido((p) => ({ q, n: (p?.n ?? 0) + 1 })); }, []);
  const fecharLuna = useCallback(() => setLunaAberta(false), []);

  // Até a sessão chegar, nada da plataforma aparece (sem login, o middleware já mandou para /login).
  if (!usuario || !perfil) return semConexaoInicial ? <SemConexaoInicial /> : <div id="app" className="app" aria-busy="true" />;
  // Rota de outro perfil (o middleware já barra; aqui cobre a navegação dentro da página).
  if (!podeAcessar(perfil, ROTA[tela])) return <AcessoNegado />;

  /* ações */
  // Técnico: os prédios dele (sem nenhum atribuído, não inventa a bancada).
  const edificio = perfil === 'tecnico'
    ? (campoD?.predios?.length ? campoD.predios.join(', ') : campoD ? 'Nenhum prédio atribuído' : '…')
    : D.sites[0]?.nome ?? indD?.sites[0]?.nome ?? EDIFICIO_PADRAO;
  const emBreve = (o: string) => aviso(o + ': próxima etapa da plataforma.');
  const irTela = (t: Tela) => {
    setLateral(false); setMenu(false);
    if (t === tela) return;
    setTela(t);
    history.pushState(null, '', ROTA[t]);
    window.scrollTo({ top: 0 });
    animar();
  };
  const irPara = (id: Destino) => {
    setLateral(false);
    if (tela !== 'visao') { setTela('visao'); history.pushState(null, '', ROTA.visao); }
    setVisao((v) => ({ ...v, ...(id === 'card-alertas' ? { todosAlertas: true } : id === 'card-ativos' ? { todosAtivos: true } : { todasMedicoes: true }) }));
    setTimeout(() => rolarAte(id), 0);
  };
  const recarregar = () => { setMenu(false); setVersao((v) => v + 1); void carregar(true); void carregarTela(tela); };
  // App de campo do técnico: cada tela e a ficha aberta ficam na URL (o voltar do celular funciona).
  const navCampo = (aba: AbaCampo, alerta: string | null = null) => {
    setLateral(false); setMenu(false);
    // A ficha aberta a partir da lista guarda isso no histórico: "Voltar" faz history.back(), sem
    // empilhar outra entrada (o voltar do celular não entra em loop).
    history.pushState({ fichaDaLista: !!alerta }, '', '/campo' + (alerta ? '?alerta=' + encodeURIComponent(alerta) : aba !== 'inicio' ? '?tela=' + aba : ''));
    setCampoNav({ aba: alerta ? 'alertas' : aba, alerta });
    window.scrollTo({ top: 0 });
    if (!alerta) { void carregar(false); animar(); }
  };
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const q = (buscaRef.current?.value ?? '').trim();
    if (!q) return;
    const n = q.toUpperCase();
    const disp = D.dispositivos.find((x) => x.codigo.toUpperCase().includes(n) || (x.ativo ?? '').toUpperCase().includes(n) || (x.codigoAtivo ?? '').toUpperCase().includes(n));
    if (disp) { setBusca(false); irPara('card-ativos'); aviso(disp.codigo + ': ' + (disp.estado === 'conectado' ? 'conectado' : 'sem comunicação') + '.'); return; }
    const med = D.medicoes.find((l) => nomeMedicao(l.medicao).toUpperCase().includes(n) || l.medicao.toUpperCase().includes(n) || l.sensor.toUpperCase().includes(n));
    if (med) { setBusca(false); irPara('card-medicoes'); aviso(nomeMedicao(med.medicao) + ': ' + valorLeitura(med) + ' (' + haQuanto(med.em) + ').'); return; }
    aviso('Nada encontrado para "' + q + '" nas leituras da plataforma.');
  };

  let i = 0;
  const criticos = D.alertas.lista.filter((a) => a.nivel === 'critico' && a.situacao === 'PENDENTE').length;
  const pendentesCampo = campoVis?.alertas.filter((a) => a.situacao === 'PENDENTE').length ?? 0;
  const andamentoCampo = campoVis?.alertas.filter((a) => a.situacao === 'CONFIRMADO').length ?? 0;
  const contagem: Record<string, number | undefined> = perfil === 'gestor' ? { alertas: criticos } : perfil === 'tecnico' ? { alertas: pendentesCampo } : {};
  const abaAtual = perfil === 'tecnico' ? campoNav.aba : tela;
  // Ações da Luna: abrir a ficha de um alerta ou ir para uma tela do próprio perfil.
  const acaoLuna = (a: AcaoLuna) => {
    if (a.tipo === 'abrir_alerta') {
      if (perfil === 'tecnico') navCampo('alertas', a.alertaId);
      else { irTela('alertas'); setAlertaSel(a.alertaId); }
    } else if (perfil !== 'tecnico' && ABAS[perfil].some(([id]) => id === a.tela)) irTela(a.tela as Tela);
  };
  // Contexto da Luna: a tela aberta e o alerta em foco (ficha do técnico ou ficha aberta na Central do gestor).
  const contextoLuna = perfil === 'tecnico'
    ? { tela: campoNav.alerta ? 'ficha' : campoNav.aba === 'alertas' ? 'campo-alertas' : campoNav.aba, alertaId: campoNav.alerta }
    : { tela: tela === 'alertas' && alertaSel ? 'ficha' : tela, alertaId: tela === 'alertas' ? alertaSel : null };
  const irAba = (id: string) => (perfil === 'tecnico' ? navCampo(id as AbaCampo) : irTela(id as Tela));
  // Técnico: o primeiro da fila sem atendimento (a lista já vem do mais crítico) fica em destaque na Luna,
  // menos quando a ficha dele já está aberta.
  const primeiroDaFila = perfil === 'tecnico' ? campoVis?.alertas.find((a) => a.situacao === 'PENDENTE') ?? null : null;
  const destaqueLuna = primeiroDaFila && primeiroDaFila.id !== campoNav.alerta
    ? { id: primeiroDaFila.id, titulo: tituloCurto(primeiroDaFila.titulo), ativo: primeiroDaFila.ativo, nivel: secaoDo(primeiroDaFila) }
    : null;

  return (
    <>
      <div id="app" className={'app' + (boot ? ' boot' : '') + (perfil === 'tecnico' ? ' app--tecnico' : '')} aria-busy={carregando}>
        <div className="shell">
          <div className="logo"><Pulso />EcoFluxo</div>
          <header className="top">
            <button className="ib burger" aria-label="Abrir menu lateral" onClick={() => setLateral((s) => !s)}><Icone n="menu" /></button>
            {perfil === 'tecnico' ? <div className="logo m-logo"><Pulso />EcoFluxo</div> : null}
            <Abas perfil={perfil} atual={abaAtual} contagem={contagem} ir={irAba} />
            <div className="acts">
              <StatusRede pwa={pwa} />
              {perfil === 'tecnico' && pwa.podeInstalar ? <button className="btn btn--line btn--sm instalar" onClick={() => void instalarApp()}><Icone n="download" cls="sm" />Instalar app</button> : null}
              <SeletorIdioma />
              {perfil === 'gestor' ? (
                <form className={'gsearch' + (busca ? ' open' : '')} id="gs" role="search" onSubmit={buscar}>
                  <button type="button" aria-label="Buscar dispositivo ou medição" onClick={() => setBusca((s) => !s)}><Icone n="search" /></button>
                  <label className="sr" htmlFor="gs-q">Buscar dispositivo ou medição</label>
                  <input id="gs-q" ref={buscaRef} type="search" placeholder="Buscar, ex.: temperatura" autoComplete="off" tabIndex={busca ? 0 : -1} />
                </form>
              ) : null}
              {perfil === 'gestor' ? (
                <button className="ib ib-sino" aria-label={'Alertas críticos sem confirmação: ' + criticos} aria-expanded={sino} aria-haspopup="dialog" onClick={() => { setMenu(false); setSino((s) => !s); }}>
                  <Icone n="bell" />{criticos ? <span className="badge">{criticos}</span> : null}
                </button>
              ) : perfil === 'tecnico' ? (
                <button className="ib" aria-label={'Alertas pendentes na sua fila: ' + pendentesCampo} onClick={() => navCampo('alertas')}>
                  <Icone n="bell" />{pendentesCampo ? <span className="badge">{pendentesCampo}</span> : null}
                </button>
              ) : null}
              <button className="avatar" aria-label={'Perfil: ' + usuario.nome + ', ' + usuario.nomePerfil} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>{usuario.iniciais}</button>
            </div>
          </header>
          <aside className={'side' + (lateral ? ' open' : '')} aria-label="Menu lateral">
            <h1 style={estilo(i++)}>Olá,<br />{primeiroNome(usuario)}!</h1>
            <p className="lead" style={estilo(i++)}>{usuario.nome} · {usuario.nomePerfil}</p>
            <div className="lbl" style={estilo(i++)}>
              Edifícios{perfil === 'gestor' ? <button className="plus" aria-label="Cadastrar edifício" onClick={() => emBreve('Cadastro de edifícios')}><Icone n="plus" cls="xs" /></button> : null}
            </div>
            <button className="sitem on" style={estilo(i++)} aria-pressed onClick={() => setLateral(false)}>
              <Icone n="building" />{edificio}<Icone n="chevD" cls="sm chev" />
            </button>
            <div className="lbl" style={estilo(i++)}>Atalhos</div>
            {perfil === 'gestor' ? (
              <>
                <button className={'sitem' + (tela === 'limites' ? ' on' : '')} style={estilo(i++)} onClick={() => irTela('limites')}><Icone n="sliders" />Limites de alerta</button>
                <div className="lbl" style={estilo(i++)}>Relatórios</div>
                <button className={'sitem' + (tela === 'fechamento' ? ' on' : '')} style={estilo(i++)} onClick={() => irTela('fechamento')}><Icone n="doc" />Fechamento de ontem</button>
              </>
            ) : perfil === 'consultor' ? (
              <>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('indicadores')}><Icone n="leaf" />Indicadores de consumo</button>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('comparar')}><Icone n="compare" />Comparar edifícios</button>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('faturas')}><Icone n="doc" />Validar fatura</button>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('exportar')}><Icone n="download" />Exportar dados</button>
              </>
            ) : (
              <>
                <button className="sitem" style={estilo(i++)} onClick={() => navCampo('alertas')}><Icone n="clock" />Aguardando atendimento<span className="meta">{pendentesCampo}</span></button>
                <button className="sitem" style={estilo(i++)} onClick={() => navCampo('alertas')}><Icone n="wrench" />Em atendimento<span className="meta">{andamentoCampo}</span></button>
              </>
            )}
          </aside>
          <main className={'panel' + (anim ? ' anim' : '')} id="main" ref={mainRef}>
            <AvisoConexao pwa={pwa} atualizadoEm={(perfil === 'gestor' ? (recebido ? D.atualizadoEm : null) : perfil === 'consultor' ? indD?.atualizadoEm : campoD?.atualizadoEm) ?? null} />
            {tela === 'ativos' ? <TelaAtivos d={ativosD} aviso={aviso} aoMudar={() => void carregarTela('ativos')} versao={versao} />
              : tela === 'alertas' ? <TelaAlertas d={alertasD} abrirId={alertaSel} aoAbrir={setAlertaSel} versao={versao} />
              : tela === 'limites' ? <TelaLimites aviso={aviso} />
              : tela === 'fechamento' ? <TelaFechamento />
              : tela === 'indicadores' ? <TelaIndicadores d={indD} edificio={edificio} gatilho={gatilho} irExportar={() => irTela('exportar')} />
              : tela === 'comparar' ? <TelaComparar versao={versao} />
              : tela === 'faturas' ? <TelaFaturas versao={versao} />
              : tela === 'exportar' ? <TelaExportar d={indD} edificio={edificio} voltar={() => irTela('indicadores')} aviso={aviso} versao={versao} />
              : tela === 'campo' ? (
                <TelaCampo
                  d={campoVis} usuario={usuario} aba={campoNav.aba} alerta={campoNav.alerta} versao={versao}
                  voltar={() => (history.state?.fichaDaLista ? history.back() : navCampo('alertas'))}
                  ir={navCampo} abrir={(id) => navCampo('alertas', id)} recarregar={() => void carregar(false)} aviso={aviso}
                />
              )
              : (
                <VisaoGeral
                  d={D} edificio={edificio} e={visao} gatilho={gatilho} versao={versao} aviso={aviso}
                  acoes={{ irPara, irCentral: (id) => { if (id) setAlertaSel(id); irTela('alertas'); }, avisar: () => { if (!ativosD) void buscarAtivos().then(setAtivosD); setAvisoAberto(true); }, mudar: (p) => setVisao((v) => ({ ...v, ...p })) }}
                />
              )}
          </main>
          {avisoAberto && perfil === 'gestor' ? (
            ativosD?.ativos.length
              ? <FormAviso ativos={ativosD.ativos} aoFechar={() => setAvisoAberto(false)} aoEnviar={(m) => { aviso(m); void carregar(false); }} />
              : null
          ) : null}
          {sino && perfil === 'gestor' ? (
            <div className="menu sino-menu" role="dialog" aria-label="Alertas abertos">
              <div className="h"><b>Alertas abertos</b><small>{D.alertas.abertos ? D.alertas.criticos + ' crítico(s) · ' + (D.alertas.atencao ?? D.alertas.abertos - D.alertas.criticos) + ' em atenção' : 'Nenhum alerta aberto'}</small></div>
              {D.alertas.lista.slice(0, 6).map((a) => (
                <button key={a.id} onClick={() => { setSino(false); setAlertaSel(a.id); irTela('alertas'); }}>
                  <span className={'av lv-' + a.nivel}><Icone n={a.nivel === 'critico' ? 'oct' : 'tri'} cls="sm" /></span>
                  <span className="sino-t"><b>{a.titulo}</b><small>{a.ativo + ' · ' + (a.situacao === 'PENDENTE' ? 'aberto' : 'em atendimento')}</small></span>
                </button>
              ))}
              <div className="sep" />
              <button onClick={() => { setSino(false); irTela('alertas'); }}><Icone n="arrowR" cls="sm" />Abrir a Central de alertas</button>
            </div>
          ) : null}
          {menu ? (
            <div className="menu" role="menu">
              <div className="h">
                <span className="avatar">{usuario.iniciais}</span>
                <div><b>{usuario.nome}</b><small>{usuario.nomePerfil}</small><br /><small>{usuario.email}</small></div>
              </div>
              <div className="sep" />
              <button role="menuitem" onClick={recarregar}><Icone n="refresh" cls="sm" />Atualizar agora</button>
              <button role="menuitem" onClick={() => { setMenu(false); location.assign('/seguranca'); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>Segurança (2FA)</button>
              {/* Manual interativo de montagem (document/outros/manual-interativo), servido de public/. Abre em outra aba para não perder o painel. */}
              <button role="menuitem" onClick={() => { setMenu(false); window.open('/manual-interativo.html', '_blank', 'noopener'); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" /><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" /></svg>Manual de instruções</button>
              <button role="menuitem" onClick={() => { setMenu(false); void sair(); }}><Icone n="logout" cls="sm" />Sair</button>
            </div>
          ) : null}
        </div>
        {!lunaAberta ? (
          <button className="luna-fab" aria-label="Abrir a Luna, agente de IA" onClick={() => abrirLuna()}>
            <LunaAvatar tam="fab" /><span className="luna-tip">Pergunte à Luna</span>
          </button>
        ) : null}
        {lateral ? <div className="scrim side-scrim" style={{ zIndex: 65 }} onClick={() => setLateral(false)} /> : null}
        {perfil === 'tecnico' ? (
          <nav className="mnav" aria-label="Navegação do app de campo">
            {([['inicio', 'Início', 'home'], ['alertas', 'Alertas', 'bell'], ['luna', 'Luna', ''], ['conta', 'Conta', 'user']] as const).map(([id, rotulo, ic]) => id === 'luna' ? (
              <button key={id} onClick={() => abrirLuna()} aria-label="Abrir a Luna, agente de IA"><LunaAvatar tam="xs" />{rotulo}</button>
            ) : (
              <button key={id} className={campoNav.aba === id ? 'on' : undefined} aria-current={campoNav.aba === id ? 'page' : undefined} onClick={() => navCampo(id)}>
                <Icone n={ic} />{rotulo}{id === 'alertas' && pendentesCampo ? <span className="cnt">{pendentesCampo}</span> : null}
              </button>
            ))}
          </nav>
        ) : null}
      </div>
      <LunaConversa aberto={lunaAberta} pedido={pedido} dados={perfil === 'gestor' && recebido ? D : null} edificio={edificio} contexto={contextoLuna} aoFechar={fecharLuna} aoAcao={acaoLuna} aviso={aviso} destaque={destaqueLuna} />
      {alertaToast ? (
        <div className={'atoast atoast--' + alertaToast.nivel} role={alertaToast.nivel === 'critico' ? 'alert' : 'status'} key={'a' + alertaToast.n}
          onMouseEnter={() => clearTimeout(timers.current.alerta)} onMouseLeave={() => agendarAlertaToast(alertaToast.nivel, 4000)}>
          <span className="atoast-ic" aria-hidden="true"><Icone n={alertaToast.nivel === 'critico' ? 'oct' : alertaToast.nivel === 'atencao' ? 'tri' : 'info'} cls="sm" /></span>
          <div className="atoast-tx">
            <b>{alertaToast.rotulo}</b>
            <span>{alertaToast.titulo}</span>
            {alertaToast.ativo ? <small>{alertaToast.ativo}</small> : null}
          </div>
          {alertaToast.id && perfil !== 'consultor' ? (
            <button className="atoast-ver" onClick={() => { const id = alertaToast.id as string; fecharAlertaToast(); acaoLuna({ tipo: 'abrir_alerta', alertaId: id, rotulo: '' }); }}>Ver</button>
          ) : null}
          <button className="atoast-x" aria-label="Fechar o aviso" onClick={fecharAlertaToast}><Icone n="x" cls="xs" /></button>
        </div>
      ) : null}
      {toast ? (
        <div className="toast" role="status" key={toast.n}>
          <span className="c"><Icone n="check" cls="xs" /></span><span>{toast.msg}</span>
        </div>
      ) : null}
      <IntroLuna />
    </>
  );
}
