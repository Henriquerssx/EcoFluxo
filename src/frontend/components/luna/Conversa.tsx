'use client';
// Conversa com a Luna (painel lateral). Pergunta escrita ou falada: tocar no microfone grava ali mesmo,
// no campo de texto, e envia quando a pessoa para de falar. A Luna responde falando só quando a
// pergunta foi feita por voz.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import type { VisaoGeral } from '@/lib/tipos';
import { sugestoesDo, perguntar, semChamado, type PeriodoLuna, type AcaoLuna, type CartaoLuna, type ConfigLuna, type ContextoLuna, type MensagemLuna, type TomLuna } from '@/lib/luna';
import type { Idioma } from '@/lib/idioma';
import { mudarPreferencia, preferencias, usePreferencias, type Preferencias } from '@/lib/preferencias';
import { sparkPath } from '@/lib/graficos';
import { primeiroNome, sessaoCaiu, useUsuario } from '@/lib/sessao';
import { ErroApi, requisitar } from '@/lib/http';
import { Icone, Rb, type NomeIcone } from '../ui';
import { LunaAvatar, type EstadoLuna } from './Avatar';
import { useIdioma } from '../IdiomaProvider';

// Tipos mínimos da Web Speech API (não fazem parte do lib.dom do TypeScript).
interface ResultadoFala { isFinal: boolean; length: number; [i: number]: { transcript: string } }
interface Reconhecedor {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ResultadoFala> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null; onend: (() => void) | null; onstart?: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type ConstrutorReconhecedor = new () => Reconhecedor;
const reconhecimento = (): ConstrutorReconhecedor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: ConstrutorReconhecedor; webkitSpeechRecognition?: ConstrutorReconhecedor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};

const ICONE_TOM: Record<TomLuna, NomeIcone> = { normal: 'check', atencao: 'tri', desconectado: 'off' };

function Cartao({ c }: { c: CartaoLuna }) {
  if (c.type === 'kpis')
    return (
      <div className="mk">
        {c.items.map((x, i) => (
          <div key={i}><span>{x[0]}</span><b>{x[1]}{x[2] ? <small>{x[2]}</small> : null}</b></div>
        ))}
      </div>
    );
  if (c.type === 'list')
    return (
      <ul className="ml">
        {c.items.map((i, k) => (
          <li key={k}><span className={'st ' + i.level}><Icone n={(i.icon as NomeIcone) || ICONE_TOM[i.level]} /></span><div><b>{i.title}</b><small>{i.sub}</small></div></li>
        ))}
      </ul>
    );
  if (c.type === 'spark') {
    const s = sparkPath(c.values, c.peak);
    return (
      <div className="ms">
        <div className="mt">{c.title || ''}</div>
        <svg viewBox={'0 0 ' + s.W + ' ' + s.H} preserveAspectRatio="none" role="img" aria-label={c.title || undefined} aria-hidden={c.title ? undefined : true}>
          <path d={s.dd + ' L' + s.W + ',' + s.H + ' L0,' + s.H + ' Z'} fill="rgba(14,143,133,.14)" />
          <path className="ln" pathLength={1} d={s.dd} fill="none" stroke="#0B4A5A" strokeWidth="2.4" />
          {s.pico ? <circle cx={s.pico.cx} cy={s.pico.cy} r="4.5" fill="#E30613" stroke="#fff" strokeWidth="2" /> : null}
        </svg>
      </div>
    );
  }
  return null;
}

export interface PedidoLuna { q?: string; n: number }

/** "D-1" não quebra no hífen dentro do botão estreito (360 px); a pergunta enviada continua a mesma. */
const semQuebra = (q: string) => q.replace(/D-1/g, 'D\u20111');

/** Período de referência dos dados da resposta: tempo real (última leitura), janela de dias ou consolidado D-1. */
const ICONE_PERIODO: Record<PeriodoLuna['tipo'], NomeIcone> = { tempo_real: 'clock', consolidado: 'check' };
function Periodo({ periodo }: { periodo?: PeriodoLuna[] }) {
  const { t } = useIdioma();
  if (!periodo?.length) return null;
  return (
    <div className="mper" role="group" aria-label={t('Período dos dados')}>
      {periodo.map((p) => (
        <span key={p.rotulo} className={'mper-chip mper-chip--' + p.tipo}><Icone n={ICONE_PERIODO[p.tipo] ?? 'clock'} cls="xs" />{t(p.rotulo)}</span>
      ))}
    </div>
  );
}

/** Alerta em destaque nas sugestões da Luna (técnico). */
export type DestaqueLuna = { id: string; titulo: string; ativo: string; nivel: 'critico' | 'atencao' | 'aviso' };
const NIVEL_DESTAQUE = {
  critico: { t: 'Crítico · comece por aqui', i: 'oct' },
  atencao: { t: 'Atenção · próximo da fila', i: 'tri' },
  aviso: { t: 'Aviso · próximo da fila', i: 'info' },
} as const;

/** Alerta da fila do técnico em destaque nas sugestões: qual é, onde, e os dois próximos passos. */
function DestaqueAlerta({ d, compacto = false, perguntar, abrir }: { d: DestaqueLuna; compacto?: boolean; perguntar: (q: string) => void; abrir: () => void }) {
  const { t } = useIdioma();
  const n = NIVEL_DESTAQUE[d.nivel];
  return (
    <div className={'luna-dest luna-dest--' + d.nivel + (compacto ? ' luna-dest--compacto' : '')} role="group" aria-label={t('Alerta em destaque: ' + t(n.t))}>
      <span className="ic" aria-hidden="true"><Icone n={n.i} cls="sm" /></span>
      <div className="t">
        <small>{t(n.t)}</small>
        <b>{t(d.titulo)}</b>
        {compacto ? null : <span>{d.ativo}</span>}
      </div>
      <div className="acts">
        <button type="button" className="btn btn--sm btn--line" onClick={() => perguntar('O que devo verificar primeiro no alerta "' + d.titulo + '" do ativo ' + d.ativo + '?')}>{t('Como resolver')}</button>
        <button type="button" className="btn btn--sm btn--accent" onClick={abrir}>{t('Abrir a ficha')}</button>
      </div>
    </div>
  );
}

/** Botões de ação da resposta (abrir a ficha, ir para outra tela). */
function Acoes({ acoes, aoAcao }: { acoes?: AcaoLuna[]; aoAcao: (a: AcaoLuna) => void }) {
  if (!acoes?.length) return null;
  return (
    <div className="macoes">
      {acoes.map((a) => (
        <button type="button" key={a.rotulo} className="btn btn--line btn--sm" onClick={() => aoAcao(a)}>
          <Icone n={a.tipo === 'abrir_alerta' ? 'tri' : 'arrowR'} cls="xs" />{a.rotulo}
        </button>
      ))}
    </div>
  );
}

// Configuração da resposta: IA (Gemini, pelo backend) ou regras locais, conforme os ajustes.
const configAtual = (): ConfigLuna => ({ ia: preferencias().usarIA });

/* Voz do navegador (reserva, quando a voz do Gemini não responde): feminina e em português. */
const FEMININAS = /francisca|thalita|maria|luciana|vit[oó]ria|helena|camila|let[ií]cia|yara|manuela|brenda|elza|giovanna|google portugu[eê]s do brasil|female|feminina/i;
const MASCULINAS = /daniel|ant[oô]nio|felipe|f[aá]bio|j[uú]lio|donato|humberto|nicolau|val[eé]rio|\bmale\b|masculin/i;
// Idioma da fala e do microfone: segue a tag en · pt do topo do painel.
const langFala = (idioma: Idioma) => (idioma === 'en' ? 'en-US' : 'pt-BR');
function vozDoNavegador(idioma: Idioma): { voz?: SpeechSynthesisVoice; feminina: boolean } {
  const vozes = window.speechSynthesis.getVoices().filter((v) => (idioma === 'en' ? /en(-|_)US/i : /pt(-|_)BR/i).test(v.lang));
  const femininas = vozes.filter((v) => FEMININAS.test(v.name) && !MASCULINAS.test(v.name));
  const escolhida = femininas.find((v) => /natural|online/i.test(v.name)) ?? femininas[0];
  if (escolhida) return { voz: escolhida, feminina: true };
  return { voz: vozes.find((v) => !MASCULINAS.test(v.name)) ?? vozes[0], feminina: false };
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.getVoices();   // as vozes carregam depois da página
  window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
}

/** Vozes femininas do Gemini (geradas no servidor). */
// "navegador": voz feminina do próprio navegador, que começa a falar na hora.
const VOZES: [string, string][] = [['navegador', 'Navegador · começa na hora'], ['Kore', 'Kore · firme'], ['Aoede', 'Aoede · leve'], ['Leda', 'Leda · jovem'], ['Sulafat', 'Sulafat · acolhedora'], ['Zephyr', 'Zephyr · animada'], ['Despina', 'Despina · suave']];

/** Interruptor liga/desliga (role="switch"), no visual do HydroVolt. */
function Interruptor({ ligado, rotulo, aoMudar }: { ligado: boolean; rotulo: string; aoMudar: (v: boolean) => void }) {
  const { t } = useIdioma();
  return <button type="button" role="switch" className="interruptor" aria-checked={ligado} aria-label={t(rotulo)} onClick={() => aoMudar(!ligado)} />;
}

type ChaveLigaDesliga = 'usarIA' | 'seguirCursor' | 'entrada';
const AJUSTES: { chave: ChaveLigaDesliga; titulo: string; texto: string }[] = [
  { chave: 'usarIA', titulo: 'Responder com a IA (Google Gemini)', texto: 'Consulta os dados e explica. Desligado, usa respostas prontas, sem enviar nada para fora.' },
  { chave: 'seguirCursor', titulo: 'Seguir o cursor com o olhar', texto: 'Os olhos da Luna acompanham o mouse.' },
  { chave: 'entrada', titulo: 'Entrada ao abrir a plataforma', texto: 'A Luna entra voando e cumprimenta você (a plataforma trava por alguns segundos).' },
];

const MAX_GUARDADAS = 30;

export function LunaConversa({
  aberto, pedido, dados, edificio, contexto, aoFechar, aoAcao, aviso, destaque = null,
}: {
  aberto: boolean;
  pedido: PedidoLuna | null;
  dados: VisaoGeral | null;
  edificio: string;
  /** Tela aberta e alerta em foco (a Luna entende "este alerta" e adianta os dados). */
  contexto: ContextoLuna;
  aoFechar: () => void;
  /** Executa uma ação da Luna (navega pela plataforma). */
  aoAcao: (a: AcaoLuna) => void;
  aviso: (msg: string) => void;
  /** Técnico: o alerta por onde começar (o primeiro da fila sem atendimento), em destaque nas sugestões. */
  destaque?: DestaqueLuna | null;
}) {
  const usuario = useUsuario();
  const { t, idioma } = useIdioma();
  // Idioma atual para a fala e o microfone (lido dentro dos callbacks).
  const idiomaRef = useRef(idioma);
  idiomaRef.current = idioma;
  const [msgs, setMsgs] = useState<MensagemLuna[]>([]);
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(false);
  const prefs = usePreferencias();
  const [texto, setTexto] = useState('');
  const [dica, setDica] = useState('');
  const [abrindo, setAbrindo] = useState(false);
  const [fechando, setFechando] = useState(false);
  const [olaFeliz, setOlaFeliz] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [falando, setFalando] = useState(false);
  const [online, setOnline] = useState(true);
  // Leitor de tela: a resposta é anunciada uma vez, inteira, quando termina de aparecer (o texto
  // "digitado" palavra a palavra não vai para a região viva, senão seria lido aos pedaços).
  const [anuncio, setAnuncio] = useState('');
  const [confirmarApagar, setConfirmarApagar] = useState(false);

  // Refs com o valor mais recente, para os eventos do microfone e da fala.
  const r = useRef({ msgs, busy, falando, dados, edificio, contexto });
  r.current.msgs = msgs; r.current.busy = busy; r.current.falando = falando; r.current.dados = dados; r.current.edificio = edificio; r.current.contexto = contexto;

  // A conversa continua ao trocar de tela (o painel não remonta) e também ao recarregar a página:
  // fica guardada nesta aba (sessionStorage), separada por conta. Some ao fechar a aba.
  const chaveConversa = usuario ? 'ecofluxo.luna.conversa.' + usuario.id : null;
  const carregada = useRef<string | null>(null);
  useEffect(() => {
    if (!chaveConversa || carregada.current === chaveConversa) return;
    carregada.current = chaveConversa;
    try {
      const salvo = window.sessionStorage.getItem(chaveConversa);
      if (salvo) setMsgs((JSON.parse(salvo) as MensagemLuna[]).filter((m) => m.text));
    } catch { /* armazenamento bloqueado: a conversa vale só enquanto a página estiver aberta */ }
  }, [chaveConversa]);
  useEffect(() => {
    if (!chaveConversa || busy || carregada.current !== chaveConversa) return;
    try {
      const guardar = msgs.filter((m) => m.text && !m.thinking).slice(-MAX_GUARDADAS).map(({ role, text, cards, src, acoes, periodo }) => ({ role, text, cards, src, acoes, periodo }));
      window.sessionStorage.setItem(chaveConversa, JSON.stringify(guardar));
    } catch { /* sem armazenamento */ }
  }, [msgs, busy, chaveConversa]);

  // Conexão: com a internet fora, a Luna avisa que está indisponível (e não trava a tela).
  useEffect(() => {
    const atualizar = () => setOnline(navigator.onLine !== false);
    atualizar();
    window.addEventListener('online', atualizar);
    window.addEventListener('offline', atualizar);
    return () => { window.removeEventListener('online', atualizar); window.removeEventListener('offline', atualizar); };
  }, []);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const escutaRef = useRef<Reconhecedor | null>(null);    // escuta da pergunta (uma por vez)
  const faladoRef = useRef('');
  const erroRef = useRef('');
  const novaTentativa = useRef(false);                     // já tentou reabrir depois de um audio-capture
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pedidoFala = useRef(0);

  // Abertura: anima o painel e a Luna do "oi" fica feliz por 1,3 s.
  const abertoAntes = useRef(false);
  useEffect(() => {
    if (aberto && !abertoAntes.current) {
      setAbrindo(true); setOlaFeliz(true); setSettings(false); setFechando(false);
      const t = setTimeout(() => { setAbrindo(false); setOlaFeliz(false); }, 1300);
      abertoAntes.current = true;
      return () => clearTimeout(t);
    }
    if (!aberto) abertoAntes.current = false;
  }, [aberto]);

  // Foco: ao fechar, volta para quem abriu a conversa (o botão da Luna ou o atalho de onde veio).
  const quemAbriu = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (aberto) { quemAbriu.current = document.activeElement as HTMLElement | null; return; }
    const el = quemAbriu.current; quemAbriu.current = null;
    if (el && el.isConnected) el.focus();
  }, [aberto]);

  // Com mensagens, a conversa acompanha a última; na tela de boas-vindas, abre no topo.
  useLayoutEffect(() => {
    const l = logRef.current; if (!l) return;
    l.scrollTop = msgs.length ? l.scrollHeight : 0;
  }, [msgs, aberto, settings]);

  // A dica do campo ("Não ouvi nada…") some sozinha.
  useEffect(() => {
    if (!dica) return;
    const t = setTimeout(() => setDica(''), 4000);
    return () => clearTimeout(t);
  }, [dica]);

  /* ---------- Fala ---------- */

  const pararFala = useCallback(() => {
    pedidoFala.current++;
    try { window.speechSynthesis?.cancel(); } catch { /* sem síntese de voz */ }
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    r.current.falando = false; setFalando(false);
  }, []);

  /** Fala o texto com a voz feminina do Gemini; se ela não responder, usa a voz do navegador. Devolve true se terminou de falar. */
  const falar = useCallback(async (frase: string): Promise<boolean> => {
    pararFala();
    const n = pedidoFala.current;
    r.current.falando = true; setFalando(true);
    const p = preferencias();
    try {
      if (p.usarIA && p.vozLuna !== 'navegador' && idiomaRef.current !== 'en') {
        try {
          // Resposta em áudio (blob), não JSON: por isso requisitar e não pedirJson.
          const resp = await requisitar('/api/luna/voz', { metodo: 'POST', corpo: { texto: frase, voz: p.vozLuna }, aoNaoAutorizar: sessaoCaiu });
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          const blob = await resp.blob();
          if (n !== pedidoFala.current) return false;
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audioRef.current = audio;
          await new Promise<void>((ok, falha) => {
            audio.onended = () => ok();
            audio.onerror = () => falha(new Error('áudio'));
            audio.play().catch(falha);
          }).finally(() => URL.revokeObjectURL(url));
          return n === pedidoFala.current;
        } catch (e) {
          if (e instanceof ErroApi && e.codigo === 'sessao') return false;
          if (n !== pedidoFala.current) return false;
        }
      }
      if (!window.speechSynthesis) return true;
      await new Promise<void>((ok) => {
        const u = new SpeechSynthesisUtterance(frase);
        u.lang = langFala(idiomaRef.current); u.rate = 1.04;
        const { voz, feminina } = vozDoNavegador(idiomaRef.current);
        if (voz) u.voice = voz;
        u.pitch = voz && feminina ? 1.05 : 1.3;
        u.onend = () => ok(); u.onerror = () => ok();
        window.speechSynthesis.speak(u);
      });
      return n === pedidoFala.current;
    } finally {
      if (n === pedidoFala.current) { audioRef.current = null; r.current.falando = false; setFalando(false); }
    }
  }, [pararFala]);

  /* ---------- Perguntas ---------- */

  const mindAsk = useCallback(async (q: string, viaVoz = false) => {
    if (r.current.busy || !q) return;
    r.current.busy = true; setBusy(true); setSettings(false);
    const hist: MensagemLuna[] = [...r.current.msgs, { role: 'u', text: q }];
    const i = hist.length;
    setMsgs([...hist, { role: 'm', thinking: true }]);
    setAnuncio('Consultando os dados…');
    const res = await perguntar(q, configAtual(), r.current.dados, r.current.edificio, hist, r.current.contexto);
    // Só responde em voz alta quando a pergunta foi feita por voz.
    if (viaVoz) void falar(res.speak || res.text);
    const atualiza = (m: Partial<MensagemLuna>) => setMsgs((ms) => ms.map((x, k) => (k === i ? { ...x, ...m } : x)));
    const ws = res.text.split(/(\s+)/);
    let k = 0;
    atualiza({ thinking: false, text: res.text, cards: res.cards, acoes: res.acoes, src: res.src, periodo: res.periodo, shown: '', streaming: true });
    const tick = () => {
      k += 2;
      atualiza({ shown: ws.slice(0, k).join('') });
      if (k < ws.length) setTimeout(tick, 26);
      else {
        atualiza({ streaming: false, shown: null });
        setAnuncio('Luna: ' + res.text);
        r.current.busy = false; setBusy(false);
        if (!viaVoz) setTimeout(() => inputRef.current?.focus(), 0);
      }
    };
    setTimeout(tick, 60);
  }, [falar]);

  /** Trata o que foi falado no microfone: envia a pergunta ou explica por que não ouviu. */
  const tratarFala = useCallback((falado: string, erro: string) => {
    const t = falado.trim();
    if (!t) {
      if (erro === 'not-allowed' || erro === 'service-not-allowed') aviso('O navegador bloqueou o microfone. Libere o acesso no cadeado da barra de endereço e tente de novo.');
      else if (erro === 'audio-capture') aviso('Não foi possível usar o microfone. Feche outros apps ou abas que estejam usando o microfone e tente de novo.');
      else if (erro === 'network') aviso('O reconhecimento de fala precisa de internet (Chrome ou Edge). Confira a conexão.');
      else if (erro && erro !== 'aborted' && erro !== 'no-speech') aviso('O reconhecimento de fala falhou. Tente de novo. (erro: ' + erro + ')');
      else if (erro !== 'aborted') setDica('Não ouvi nada. Toque no microfone e fale.');
      return;
    }
    // "Oi, Luna, ..." no começo é só um cumprimento: a pergunta é o resto.
    void mindAsk(semChamado(t) || t, true);
  }, [aviso, mindAsk]);

  /* ---------- Microfone ----------
   * Cada toque abre uma escuta curta do navegador, que termina sozinha quando a pessoa para de falar. */

  const concluir = useCallback(() => {
    const falado = faladoRef.current, erro = erroRef.current;
    faladoRef.current = ''; erroRef.current = '';
    setOuvindo(false); setTexto('');
    tratarFala(falado, erro);
  }, [tratarFala]);

  const abrirEscuta = useCallback((): boolean => {
    const SR = reconhecimento();
    if (!SR || escutaRef.current) return false;
    const rec = new SR();
    escutaRef.current = rec; faladoRef.current = ''; erroRef.current = '';
    rec.lang = langFala(idiomaRef.current); rec.interimResults = true; rec.continuous = false;
    rec.onresult = (e) => {
      if (escutaRef.current !== rec) return;
      let frase = '';
      for (let i = 0; i < e.results.length; i++) frase += e.results[i][0].transcript;
      faladoRef.current = frase; setTexto(frase);
    };
    rec.onerror = (e) => { erroRef.current = e?.error ?? 'erro'; console.warn('[luna] microfone: ' + erroRef.current); };
    rec.onend = () => {
      if (escutaRef.current !== rec) return;
      escutaRef.current = null;
      // O microfone pode demorar a ficar livre: tenta de novo uma vez, 1 s depois.
      if (erroRef.current === 'audio-capture' && !faladoRef.current && !novaTentativa.current) {
        novaTentativa.current = true;
        setTimeout(() => { if (!abrirEscutaRef.current()) concluir(); }, 1000);
        return;
      }
      concluir();
    };
    try { rec.start(); return true; }
    catch { escutaRef.current = null; return false; }
  }, [concluir]);
  const abrirEscutaRef = useRef(abrirEscuta);
  abrirEscutaRef.current = abrirEscuta;

  /** Toque no microfone: grava a pergunta no próprio campo de texto. */
  const ouvir = useCallback(() => {
    if (!reconhecimento()) { aviso('Este navegador não reconhece fala. Use o Chrome ou o Edge.'); return; }
    if (escutaRef.current || r.current.busy) return;
    pararFala(); setDica(''); novaTentativa.current = false;
    setOuvindo(true);
    if (!abrirEscuta()) { setOuvindo(false); aviso('Não consegui ligar o microfone. Recarregue a página e tente de novo.'); }
  }, [aviso, pararFala, abrirEscuta]);

  /** Para de gravar e envia o que já foi falado. */
  const pararGravacao = useCallback(() => {
    try { escutaRef.current?.stop(); } catch { /* já parou */ }
  }, []);

  useEffect(() => () => { try { escutaRef.current?.abort(); } catch { /* já parou */ } pararFala(); }, [pararFala]);

  // Pedidos vindos do painel (botão da Luna).
  useEffect(() => {
    if (!pedido) return;
    if (pedido.q) void mindAsk(pedido.q);
    else { const t = setTimeout(() => inputRef.current?.focus(), 60); return () => clearTimeout(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido]);

  const fechar = useCallback(() => {
    pararFala();
    pararGravacao();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { setFechando(true); setTimeout(() => { setFechando(false); aoFechar(); }, 220); }
    else aoFechar();
  }, [aoFechar, pararFala, pararGravacao]);

  // Esc: para a gravação, depois a fala e, por último, fecha a conversa.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !aberto) return;
      if (escutaRef.current) pararGravacao();
      else if (r.current.falando) pararFala();
      else aoFechar();
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [aberto, aoFechar, pararFala, pararGravacao]);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const q = texto.trim();
    if (q && !ouvindo) { setTexto(''); void mindAsk(q); }
  };

  const tocarMicrofone = () => {
    if (ouvindo) { pararGravacao(); return; }
    ouvir();
  };

  const apagarConversa = () => {
    if (busy) return;
    pararFala(); setMsgs([]); setSettings(false); setConfirmarApagar(false);
    try { if (chaveConversa) window.sessionStorage.removeItem(chaveConversa); } catch { /* sem armazenamento */ }
    aviso('Conversa com a Luna apagada.');
  };

  const estadoHello: EstadoLuna = olaFeliz ? 'happy' : 'idle';
  const estadoCabecalho: EstadoLuna = ouvindo ? 'listening' : falando ? 'speaking' : busy ? 'thinking' : 'idle';

  return (
    <div id="mind-root">
      {aberto ? (
        <aside className={'mind' + (abrindo ? ' abrindo' : '') + (fechando ? ' fechando' : '')} id="mind" role="dialog" aria-label={t('Luna, agente de dados')}>
          <header className="mind-hd">
            <LunaAvatar tam="md" estado={estadoCabecalho} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>Luna</b>
{!online ? <small className="mind-ctx" role="status">{t('Sem conexão: indisponível')}</small> : null}
            </div>
            <Rb icone="settings" label="Seus ajustes da Luna" cls="rb--sm" ariaPressed={settings} onClick={() => setSettings((s) => !s)} />
            <Rb icone="x" label="Fechar a Luna" cls="rb--sm" onClick={fechar} />
          </header>
          {settings ? (
            <div className="mind-log msheet">
              <h4>{t('Seus ajustes')}</h4>
              <div className="luna-sobre">
                <LunaAvatar tam="xs" />
                <p>{t('A ')}<b>Luna</b>{t(' é a agente de IA do EcoFluxo: consulta os dados da bancada e explica o que significam.')}</p>
              </div>
              <div className="ajustes" role="group" aria-label={t('Ajustes da Luna')}>
                {AJUSTES.map((a) => (
                  <div className="ajuste" key={a.chave}>
                    <div><b>{t(a.titulo)}</b><small>{t(a.texto)}</small></div>
                    <Interruptor ligado={prefs[a.chave]} rotulo={a.titulo} aoMudar={(v) => mudarPreferencia(a.chave as keyof Preferencias, v as never)} />
                  </div>
                ))}
                <div className="ajuste">
                  <div><b>{t('Voz da Luna')}</b><small>{t('A do navegador começa na hora. As do Gemini soam mais naturais, mas demoram uns 3 s e têm limite diário.')}</small></div>
                  <div className="voz">
                    <label className="sr" htmlFor="luna-voz">{t('Voz da Luna')}</label>
                    <select className="sel sel--line" id="luna-voz" value={prefs.vozLuna} onChange={(e) => mudarPreferencia('vozLuna', e.target.value)}>
                      {VOZES.map(([v, rotulo]) => <option key={v} value={v}>{t(rotulo)}</option>)}
                    </select>
                    <Rb icone="vol" label="Ouvir a voz" cls="rb--line rb--sm" onClick={() => { void falar(t('Oi, ' + primeiroNome(usuario) + '! Eu sou a Luna. Como posso ajudar?')); }} />
                  </div>
                </div>
              </div>
              <h4>{t('Personalização')}</h4>
              <div className="ajustes" role="group" aria-label={t('Personalização das respostas')}>
                <div className="ajuste">
                  <div><b>{t('Tamanho das respostas')}</b><small>{t('Curtas vão direto ao dado. Detalhadas explicam o que o dado significa para você.')}</small></div>
                  <div className="voz">
                    <label className="sr" htmlFor="luna-estilo">{t('Tamanho das respostas')}</label>
                    <select className="sel sel--line" id="luna-estilo" value={prefs.estiloResposta} onChange={(e) => mudarPreferencia('estiloResposta', e.target.value === 'detalhada' ? 'detalhada' : 'curta')}>
                      <option value="curta">{t('Curtas')}</option>
                      <option value="detalhada">{t('Detalhadas')}</option>
                    </select>
                  </div>
                </div>
                <div className="ajuste">
                  <div><b>{t('Recomendar o próximo passo')}</b><small>{t('No fim da resposta, uma sugestão prática: por onde começar, o que verificar ou o que melhora o indicador.')}</small></div>
                  <Interruptor ligado={prefs.recomendacoes} rotulo="Recomendar o próximo passo" aoMudar={(v) => mudarPreferencia('recomendacoes', v)} />
                </div>
                <div className="ajuste">
                  <div><b>{t('Como a Luna chama você')}</b><small>{t('Em branco, ela usa o nome da sua conta. O idioma segue a tag en · pt do topo.')}</small></div>
                  <div className="voz">
                    <label className="sr" htmlFor="luna-nome">{t('Como a Luna chama você')}</label>
                    <input className="inp" id="luna-nome" maxLength={30} placeholder={primeiroNome(usuario)} value={prefs.tratamento} onChange={(e) => mudarPreferencia('tratamento', e.target.value.replace(/[^\p{L} '.-]/gu, '').slice(0, 30))} />
                  </div>
                </div>
              </div>
              {/* Apagar não tem volta: pede confirmação antes. */}
              {confirmarApagar ? (
                <div className="acoes" role="group" aria-labelledby="luna-apagar-t" style={{ flexWrap: 'wrap' }}>
                  <p id="luna-apagar-t" style={{ margin: 0, flexBasis: '100%' }}>{t('Apagar toda a conversa? Não dá para desfazer.')}</p>
                  <button type="button" className="btn btn--soft" onClick={apagarConversa} disabled={busy}>{t('Apagar a conversa')}</button>
                  <button type="button" className="btn btn--accent" onClick={() => setConfirmarApagar(false)}>{t('Cancelar')}</button>
                </div>
              ) : (
                <div className="acoes">
                  <button type="button" className="btn btn--soft" onClick={() => setConfirmarApagar(true)} disabled={busy || !msgs.length}>{t('Apagar a conversa')}</button>
                  <button type="button" className="btn btn--accent" onClick={() => setSettings(false)}>{t('Voltar à conversa')}</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <p className="sr" aria-live="polite">{t(anuncio)}</p>
              <div className="mind-log" id="mind-log" ref={logRef}>
                {msgs.length ? (
                  msgs.map((m, i) =>
                    m.role === 'u' ? (
                      <div className="msg u" key={i}><span className="sr">{t('Você:')} </span>{m.text}</div>
                    ) : (
                      <div className="msg m" key={i}>
                        <LunaAvatar tam="xs" />
                        <div className="body">
                          <span className="sr">{t('Luna:')} </span>
                          {m.thinking ? (
                            <><span className="typing"><i /><i /><i /></span><span className="thk">{t('Consultando os dados…')}</span></>
                          ) : (
                            <>
                              <p className="mtx" id={'mtx-' + i}>{m.shown != null ? m.shown : m.text}{m.streaming ? <span className="caret" /> : null}</p>
                              {m.streaming ? null : (
                                <>
                                  <Periodo periodo={m.periodo} />
                                  {(m.cards || []).map((c, k) => <Cartao key={k} c={c} />)}
                                  <Acoes acoes={m.acoes} aoAcao={aoAcao} />
                                  {(m.src || []).length ? <div className="msrc"><Icone n="doc" cls="xs" />{t('Fontes:')} {(m.src || []).join(' · ')}</div> : null}
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    ),
                  )
                ) : (
                  <div className="luna-hello">
                    <LunaAvatar tam="lg" estado={estadoHello} />
                    <h4>{t('Oi, ' + (prefs.tratamento || primeiroNome(usuario)))}{t('! Eu sou a ')}<span>Luna</span></h4>
                    <p>{t(usuario?.perfil === 'consultor' ? 'Pergunte sobre consumo, saúde dos dados e sustentabilidade de cada prédio.' : usuario?.perfil === 'tecnico' ? 'Pergunte por onde começar ou o que aconteceu em um alerta.' : 'Pergunte sobre consumo, alertas e dispositivos.')}{t(' Escreva ou toque no microfone e fale.')}</p>
                    {destaque ? <DestaqueAlerta d={destaque} perguntar={(q) => void mindAsk(q)} abrir={() => { aoAcao({ tipo: 'abrir_alerta', alertaId: destaque.id, rotulo: '' }); aoFechar(); }} /> : null}
                    <p className="luna-sug-tit" id="luna-sug-tit">{t('Sugestões de perguntas')}</p>
                    <div className="luna-sug" role="group" aria-labelledby="luna-sug-tit">
                      {sugestoesDo(usuario?.perfil, contexto).map(([ic, q]) => (
                        <button type="button" key={q} onClick={() => mindAsk(q)}><span className="ic"><Icone n={ic as NomeIcone} cls="sm" /></span>{semQuebra(t(q))}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <form className="mind-ft" id="mind-form" onSubmit={enviar}>
                {msgs.length && destaque ? <DestaqueAlerta d={destaque} compacto perguntar={(q) => void mindAsk(q)} abrir={() => { aoAcao({ tipo: 'abrir_alerta', alertaId: destaque.id, rotulo: '' }); aoFechar(); }} /> : null}
                {msgs.length ? (
                  <div className="luna-chips">
                    {sugestoesDo(usuario?.perfil, contexto).map(([ic, q]) => (
                      <button type="button" className="stchip" key={q} onClick={() => mindAsk(q)}><Icone n={ic as NomeIcone} cls="xs" />{semQuebra(t(q))}</button>
                    ))}
                  </div>
                ) : null}
                <div className="luna-in">
                  <label className="sr" htmlFor="mind-q">{t('Pergunte à Luna')}</label>
                  <input
                    id="mind-q" ref={inputRef} autoComplete="off" disabled={busy} readOnly={ouvindo} value={texto}
                    placeholder={t(ouvindo ? 'Ouvindo… fale sua pergunta' : dica || 'Pergunte qualquer coisa à Luna…')}
                    onChange={(e) => { setTexto(e.target.value); setDica(''); }}
                  />
                  <button
                    type="button" className={'rb' + (ouvindo ? ' gravando' : '')} aria-pressed={ouvindo}
                    aria-label={t(ouvindo ? 'Parar de gravar' : falando ? 'Interromper e falar com a Luna' : 'Falar com a Luna')}
                    onClick={tocarMicrofone} disabled={busy && !ouvindo}
                  >
                    <Icone n={ouvindo ? 'stop' : 'mic'} cls="sm" />
                  </button>
                  <button className="rb send" type="submit" aria-label={t('Enviar')} disabled={busy || ouvindo || !texto.trim()}><Icone n="send" cls="sm" /></button>
                </div>
              </form>
            </>
          )}
        </aside>
      ) : null}
    </div>
  );
}
