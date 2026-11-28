'use client';
// Conversa com a Luna (painel lateral). Pergunta escrita ou falada: tocar no microfone grava ali mesmo,
// no campo de texto, e envia quando a pessoa para de falar. A Luna responde falando só quando a
// pergunta foi feita por voz.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import type { VisaoGeral } from '@/lib/tipos';
import { sugestoesDo, perguntar, semChamado, type CartaoLuna, type ConfigLuna, type MensagemLuna, type TomLuna } from '@/lib/luna';
import { mudarPreferencia, preferencias, usePreferencias, type Preferencias } from '@/lib/preferencias';
import { sparkPath } from '@/lib/graficos';
import { primeiroNome, sessaoCaiu, useUsuario } from '@/lib/sessao';
import { Icone, Rb, type NomeIcone } from '../ui';
import { LunaAvatar, type EstadoLuna } from './Avatar';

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
        <svg viewBox={'0 0 ' + s.W + ' ' + s.H} preserveAspectRatio="none">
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

// Configuração da resposta: IA (Gemini, pelo backend) ou regras locais, conforme os ajustes.
const configAtual = (): ConfigLuna => ({ ia: preferencias().usarIA });

/* Voz do navegador (reserva, quando a voz do Gemini não responde): feminina e em português. */
const FEMININAS = /francisca|thalita|maria|luciana|vit[oó]ria|helena|camila|let[ií]cia|yara|manuela|brenda|elza|giovanna|google portugu[eê]s do brasil|female|feminina/i;
const MASCULINAS = /daniel|ant[oô]nio|felipe|f[aá]bio|j[uú]lio|donato|humberto|nicolau|val[eé]rio|\bmale\b|masculin/i;
function vozDoNavegador(): { voz?: SpeechSynthesisVoice; feminina: boolean } {
  const vozes = window.speechSynthesis.getVoices().filter((v) => /pt(-|_)BR/i.test(v.lang));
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
  return <button type="button" role="switch" className="interruptor" aria-checked={ligado} aria-label={rotulo} onClick={() => aoMudar(!ligado)} />;
}

type ChaveLigaDesliga = 'usarIA' | 'seguirCursor' | 'entrada';
const AJUSTES: { chave: ChaveLigaDesliga; titulo: string; texto: string }[] = [
  { chave: 'usarIA', titulo: 'Responder com a IA (Google Gemini)', texto: 'Consulta os dados e explica. Desligado, usa respostas prontas, sem enviar nada para fora.' },
  { chave: 'seguirCursor', titulo: 'Seguir o cursor com o olhar', texto: 'Os olhos da Luna acompanham o mouse.' },
  { chave: 'entrada', titulo: 'Entrada ao abrir a plataforma', texto: 'A Luna entra voando e cumprimenta você (a plataforma trava por alguns segundos).' },
];

export function LunaConversa({
  aberto, pedido, dados, edificio, aoFechar, aviso,
}: {
  aberto: boolean;
  pedido: PedidoLuna | null;
  dados: VisaoGeral | null;
  edificio: string;
  aoFechar: () => void;
  aviso: (msg: string) => void;
}) {
  const usuario = useUsuario();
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

  // Refs com o valor mais recente, para os eventos do microfone e da fala.
  const r = useRef({ msgs, busy, falando, dados, edificio });
  r.current.msgs = msgs; r.current.busy = busy; r.current.falando = falando; r.current.dados = dados; r.current.edificio = edificio;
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
      if (p.usarIA && p.vozLuna !== 'navegador') {
        try {
          const resp = await fetch('/api/luna/voz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: frase, voz: p.vozLuna }) });
          if (resp.status === 401) { sessaoCaiu(); return false; }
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
        } catch {
          if (n !== pedidoFala.current) return false;
        }
      }
      if (!window.speechSynthesis) return true;
      await new Promise<void>((ok) => {
        const u = new SpeechSynthesisUtterance(frase);
        u.lang = 'pt-BR'; u.rate = 1.04;
        const { voz, feminina } = vozDoNavegador();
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
    const res = await perguntar(q, configAtual(), r.current.dados, r.current.edificio, hist);
    // Só responde em voz alta quando a pergunta foi feita por voz.
    if (viaVoz) void falar(res.speak || res.text);
    const atualiza = (m: Partial<MensagemLuna>) => setMsgs((ms) => ms.map((x, k) => (k === i ? { ...x, ...m } : x)));
    const ws = res.text.split(/(\s+)/);
    let k = 0;
    atualiza({ thinking: false, text: res.text, cards: res.cards, src: res.src, shown: '', streaming: true });
    const tick = () => {
      k += 2;
      atualiza({ shown: ws.slice(0, k).join('') });
      if (k < ws.length) setTimeout(tick, 26);
      else {
        atualiza({ streaming: false, shown: null });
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
      else if (erro === 'audio-capture') aviso('O navegador não conseguiu usar o microfone. Feche outras abas ou programas que estejam com o microfone aberto e tente de novo. (erro: audio-capture)');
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
    rec.lang = 'pt-BR'; rec.interimResults = true; rec.continuous = false;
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
    pararFala(); setMsgs([]); setSettings(false);
    aviso('Conversa com a Luna apagada.');
  };

  const estadoHello: EstadoLuna = olaFeliz ? 'happy' : 'idle';
  const estadoCabecalho: EstadoLuna = ouvindo ? 'listening' : falando ? 'speaking' : busy ? 'thinking' : 'idle';

  return (
    <div id="mind-root">
      {aberto ? (
        <aside className={'mind' + (abrindo ? ' abrindo' : '') + (fechando ? ' fechando' : '')} id="mind" role="dialog" aria-label="Luna, agente de dados">
          <header className="mind-hd">
            <LunaAvatar tam="md" estado={estadoCabecalho} />
            <div style={{ flex: 1, minWidth: 0 }}><b>Luna</b></div>
            <Rb icone="settings" label="Seus ajustes da Luna" cls="rb--sm" ariaPressed={settings} onClick={() => setSettings((s) => !s)} />
            <Rb icone="x" label="Fechar a Luna" cls="rb--sm" onClick={fechar} />
          </header>
          {settings ? (
            <div className="mind-log msheet">
              <h4>Seus ajustes</h4>
              <div className="luna-sobre">
                <LunaAvatar tam="xs" />
                <p>A <b>Luna</b> é a agente de IA do EcoFluxo: consulta os dados da bancada e explica o que eles significam. Pergunte escrevendo ou pelo microfone.</p>
              </div>
              <div className="ajustes" role="group" aria-label="Ajustes da Luna">
                {AJUSTES.map((a) => (
                  <div className="ajuste" key={a.chave}>
                    <div><b>{a.titulo}</b><small>{a.texto}</small></div>
                    <Interruptor ligado={prefs[a.chave]} rotulo={a.titulo} aoMudar={(v) => mudarPreferencia(a.chave as keyof Preferencias, v as never)} />
                  </div>
                ))}
                <div className="ajuste">
                  <div><b>Voz da Luna</b><small>A do navegador começa na hora. As do Gemini soam mais naturais, mas levam uns 3 s e a chave gratuita permite poucas falas por dia.</small></div>
                  <div className="voz">
                    <label className="sr" htmlFor="luna-voz">Voz da Luna</label>
                    <select className="sel sel--line" id="luna-voz" value={prefs.vozLuna} onChange={(e) => mudarPreferencia('vozLuna', e.target.value)}>
                      {VOZES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                    <Rb icone="vol" label="Ouvir a voz" cls="rb--line rb--sm" onClick={() => { void falar('Oi, ' + primeiroNome(usuario) + '! Eu sou a Luna. Como posso ajudar?'); }} />
                  </div>
                </div>
              </div>
              <div className="acoes">
                <button className="btn btn--soft" onClick={apagarConversa} disabled={busy || !msgs.length}>Apagar a conversa</button>
                <button className="btn btn--accent" onClick={() => setSettings(false)}>Voltar à conversa</button>
              </div>
            </div>
          ) : (
            <>
              <div className="mind-log" id="mind-log" aria-live="polite" ref={logRef}>
                {msgs.length ? (
                  msgs.map((m, i) =>
                    m.role === 'u' ? (
                      <div className="msg u" key={i}>{m.text}</div>
                    ) : (
                      <div className="msg m" key={i}>
                        <LunaAvatar tam="xs" />
                        <div className="body">
                          {m.thinking ? (
                            <><span className="typing"><i /><i /><i /></span><span className="thk">Consultando os dados…</span></>
                          ) : (
                            <>
                              <p className="mtx" id={'mtx-' + i}>{m.shown != null ? m.shown : m.text}{m.streaming ? <span className="caret" /> : null}</p>
                              {m.streaming ? null : (
                                <>
                                  {(m.cards || []).map((c, k) => <Cartao key={k} c={c} />)}
                                  {(m.src || []).length ? <div className="msrc"><Icone n="doc" cls="xs" />Fontes: {(m.src || []).join(' · ')}</div> : null}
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
                    <h4>Oi, {primeiroNome(usuario)}! Eu sou a <span>Luna</span></h4>
                    <p>Pergunte sobre as medições, o consumo e os dispositivos da bancada. Escreva ou toque no microfone e fale.</p>
                    <div className="luna-sug">
                      {sugestoesDo(usuario?.perfil).map(([ic, q]) => (
                        <button type="button" key={q} onClick={() => mindAsk(q)}><span className="ic"><Icone n={ic} cls="sm" /></span>{q}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <form className="mind-ft" id="mind-form" onSubmit={enviar}>
                {msgs.length ? (
                  <div className="luna-chips">
                    {sugestoesDo(usuario?.perfil).map(([ic, q]) => (
                      <button type="button" className="stchip" key={q} onClick={() => mindAsk(q)}><Icone n={ic} cls="xs" />{q}</button>
                    ))}
                  </div>
                ) : null}
                <div className="luna-in">
                  <label className="sr" htmlFor="mind-q">Pergunte à Luna</label>
                  <input
                    id="mind-q" ref={inputRef} autoComplete="off" disabled={busy} readOnly={ouvindo} value={texto}
                    placeholder={ouvindo ? 'Ouvindo… fale sua pergunta' : dica || 'Pergunte qualquer coisa à Luna…'}
                    onChange={(e) => { setTexto(e.target.value); setDica(''); }}
                  />
                  <button
                    type="button" className={'rb' + (ouvindo ? ' gravando' : '')} aria-pressed={ouvindo}
                    aria-label={ouvindo ? 'Parar de gravar' : falando ? 'Interromper e falar com a Luna' : 'Falar com a Luna'}
                    onClick={tocarMicrofone} disabled={busy && !ouvindo}
                  >
                    <Icone n={ouvindo ? 'stop' : 'mic'} cls="sm" />
                  </button>
                  <button className="rb send" type="submit" aria-label="Enviar" disabled={busy || ouvindo || !texto.trim()}><Icone n="send" cls="sm" /></button>
                </div>
              </form>
            </>
          )}
        </aside>
      ) : null}
    </div>
  );
}
