'use client';
// Peças de interface reaproveitadas pelas telas (mesmo HTML e classes do painel original).
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { agoraServidor } from '@/lib/relogio';
import type { Comunicacao, Nivel, Situacao, StatusLeitura } from '@/lib/tipos';
import { grupoMedicao } from '@/lib/medicoes';
import { useIdioma } from './IdiomaProvider';

// Tradução: os componentes daqui recebem os textos em português (props string) e aplicam t() ao
// renderizar. Quem os usa NUNCA passa t(...) nas props, para o texto não ser traduzido duas vezes.

/* Ícones (traço 1.8, 24x24), em JSX (sem HTML em texto) */
export const IC = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  cpu: <><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></>,
  gauge: <><path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 14l4-5"/></>,
  bell: <><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></>,
  arrowR: <><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></>,
  check: <><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/></>,
  tri: <><path d="M12 4l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.6v.01"/></>,
  oct: <><path d="M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7z"/><path d="M12 8v5M12 16v.01"/></>,
  off: <><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></>,
  x: <><path d="M6 6l12 12M18 6L6 18"/></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14 4l2-2"/><path d="M20 20v-5h-5"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></>,
  ur: <><path d="M7 17L17 7"/><path d="M8 7h9v9"/></>,
  chevD: <><path d="M6 9l6 6 6-6"/></>,
  chev: <><path d="M9 6l6 6-6 6"/></>,
  chevL: <><path d="M15 6l-6 6 6 6"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  doc: <><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/></>,
  building: <><path d="M4 21V5l8-2v18"/><path d="M12 9h8v12"/><path d="M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 17v.01"/></>,
  bolt: <><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></>,
  drop: <><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/></>,
  wave: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
  signal: <><path d="M4 18v-2M9 18v-5M14 18v-8M19 18V6"/></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></>,
  send: <><path d="M5 12h13"/><path d="M12 5l7 7-7 7"/></>,
  stop: <><rect x="7" y="7" width="10" height="10" rx="2"/></>,
  sparkle: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/></>,
  chat: <><path d="M4 5h16v11H9l-5 4z"/></>,
  vol: <><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></>,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>,
  eyeOff: <><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>,
  logout: <><path d="M10 4H5v16h5"/><path d="M16 8l4 4-4 4M9 12h11"/></>,
  download: <><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></>,
  leaf: <><path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></>,
  arrowL: <><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></>,
  compare: <><path d="M7 4v16M17 4v16"/><path d="M3 8l4-4 4 4M13 16l4 4 4-4"/></>,
  thermo: <><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/></>,
  leak: <><path d="M12 3s5 6 5 9.5a5 5 0 0 1-10 0C7 9 12 3 12 3z"/><path d="M3 21h18M6 18h12"/></>,
  wrench: <><path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L3 18l3 3 6.4-6.4a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.8-.7-.7-2.8z"/></>,
  printer: <><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/></>,
  home: <><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></>,
  sliders: <><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></>,
  megafone: <><path d="M3 10v4a1 1 0 0 0 1 1h3l8 5V4L7 9H4a1 1 0 0 0-1 1z"/><path d="M19 9a4 4 0 0 1 0 6"/></>,
  dl: <><path d="M17 7L7 17"/><path d="M16 17H7V8"/></>,
} satisfies Record<string, ReactNode>;
export type NomeIcone = keyof typeof IC;

export function Icone({ n, cls }: { n: NomeIcone; cls?: string }) {
  return <svg className={'i' + (cls ? ' ' + cls : '')} viewBox="0 0 24 24" aria-hidden="true">{IC[n]}</svg>;
}

export const LVL: Record<Nivel, { t: string; i: NomeIcone }> = {
  normal: { t: 'Normal', i: 'check' },
  atencao: { t: 'Atenção', i: 'tri' },
  critico: { t: 'Crítico', i: 'oct' },
  desconectado: { t: 'Desconectado', i: 'off' },
};
export const SIT: Record<Situacao, string> = { PENDENTE: 'Aberto', CONFIRMADO: 'Em atendimento', RESOLVIDO: 'Resolvido' };

/** Ícone de cada categoria de alerta (RF08). */
export const ICONE_CATEGORIA: Record<string, NomeIcone> = {
  temperatura: 'thermo', umidade: 'drop', energia: 'bolt', agua: 'drop', vazamento: 'leak', vibracao: 'wave', comunicacao: 'off', aviso: 'megafone', presenca: 'signal', sensor: 'cpu',
};
export const iconeDaCategoria = (c?: string): NomeIcone => ICONE_CATEGORIA[c ?? ''] ?? 'bell';
export function EstadoIcone({ nivel }: { nivel: Nivel }) {
  const { t } = useIdioma();
  return <span className={'st ' + nivel}><Icone n={LVL[nivel].i} />{t(LVL[nivel].t)}</span>;
}
export const iconeDoTipo = (t: string): NomeIcone =>
  /HVAC|CHILLER/i.test(t) ? 'cpu' : /HIDRO|AGUA/i.test(t) ? 'drop' : /QUADRO|ELETR|ENERG/i.test(t) ? 'bolt' : /BOMBA/i.test(t) ? 'wave' : 'gauge';

/** Aparência de um estado: texto, ícone e classe de cor do HydroVolt (normal, atencao, desconectado). */
export interface Aparencia { t: string; i: NomeIcone; cls: 'normal' | 'atencao' | 'desconectado' }

/** Comunicação do dispositivo (RF07). */
export const COM: Record<Comunicacao, Aparencia> = {
  conectado: { t: 'Conectado', i: 'check', cls: 'normal' },
  desconectado: { t: 'Desconectado', i: 'off', cls: 'desconectado' },
};
/** Status que o próprio firmware grava em cada leitura (RF06). */
export const LEITURA: Record<StatusLeitura, Aparencia> = {
  STATUS_NORMAL: { t: 'Válida', i: 'check', cls: 'normal' },
  STATUS_SENSOR_FAULT: { t: 'Falha de sensor', i: 'tri', cls: 'atencao' },
};

const ICONE_GRUPO: Record<string, NomeIcone> = { energia: 'bolt', agua: 'drop', ambiente: 'gauge', presenca: 'signal' };
export const iconeDaMedicao = (m: string): NomeIcone => ICONE_GRUPO[grupoMedicao(m) ?? ''] ?? 'wave';

export function Chip({ a }: { a: Aparencia }) {
  const { t } = useIdioma();
  return <span className={'chip chip--' + a.cls}><Icone n={a.i} cls="sm" />{t(a.t)}</span>;
}
export function Estado({ a }: { a: Aparencia }) {
  const { t } = useIdioma();
  return <span className={'st ' + a.cls}><Icone n={a.i} />{t(a.t)}</span>;
}

/** Botão redondo com ícone (rb). */
export function Rb({ icone, label, cls, onClick, type = 'button', ariaPressed }: { icone: NomeIcone; label: string; cls?: string; onClick?: () => void; type?: 'button' | 'submit'; ariaPressed?: boolean }) {
  const { t } = useIdioma();
  return (
    <button type={type} className={'rb ' + (cls ?? '')} aria-label={t(label)} aria-pressed={ariaPressed} onClick={onClick}>
      <Icone n={icone} cls="sm" />
    </button>
  );
}

/** Título com as palavras animadas na entrada (classe .w). */
export function Palavras({ texto }: { texto: string }) {
  const { t } = useIdioma();
  return (
    <>
      {t(texto).split(' ').map((w, i) => (
        <Fragment key={i}>
          {i > 0 ? ' ' : ''}
          <span className="w"><span style={{ '--wi': i } as CSSProperties}>{w}</span></span>
        </Fragment>
      ))}
    </>
  );
}

export const Pulso = ({ estilo }: { estilo?: CSSProperties }) => (
  <svg className="pulso" style={estilo} viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="12" fill="#0B4A5A" />
    <path d="M14.5 22.5a11 11 0 0 1 11 11" fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" />
    <path d="M14.5 13.5a20 20 0 0 1 20 20" fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" />
    <circle cx="15.5" cy="32.5" r="4.4" fill="#E30613" />
  </svg>
);

// Posição anterior de cada indicador, para ele deslizar do botão antigo para o novo.
const POSICOES: Record<string, { x: number; w: number }> = {};

/** Coloca o indicador (.ind) sob o botão ativo do grupo, com a transição do original. */
function posicionar(c: HTMLElement | null, chave: string) {
  if (!c) return;
  const ind = c.querySelector<HTMLElement>(':scope > .ind');
  const on = c.querySelector<HTMLElement>(':scope > button.on, :scope > button[aria-pressed="true"]');
  if (!ind) return;
  if (!on) { ind.style.opacity = '0'; return; }
  const x = on.offsetLeft, w = on.offsetWidth, p = POSICOES[chave];
  ind.style.opacity = '1';
  if (p && (p.x !== x || p.w !== w)) {
    ind.style.transition = 'none'; ind.style.transform = 'translateX(' + p.x + 'px)'; ind.style.width = p.w + 'px';
    void ind.offsetWidth; ind.style.transition = '';
  } else if (!p) {
    ind.style.transition = 'none'; requestAnimationFrame(() => { ind.style.transition = ''; });
  }
  ind.style.transform = 'translateX(' + x + 'px)'; ind.style.width = w + 'px';
  POSICOES[chave] = { x, w };
}

export function useIndicador<T extends HTMLElement = HTMLDivElement>(chave: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => posicionar(ref.current, chave));
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const r = () => { clearTimeout(t); t = setTimeout(() => posicionar(ref.current, chave), 120); };
    window.addEventListener('resize', r);
    // As fontes da web mudam a largura dos botões quando terminam de carregar.
    document.fonts?.ready.then(() => posicionar(ref.current, chave));
    return () => { clearTimeout(t); window.removeEventListener('resize', r); };
  }, [chave]);
  return ref;
}

/** Botões segmentados (seg) com o indicador deslizante. */
export function Segmentado<T extends string>({ chave, valor, opcoes, label, aoMudar }: { chave: string; valor: T; opcoes: [T, string][]; label: string; aoMudar: (v: T) => void }) {
  const { t } = useIdioma();
  const ref = useIndicador(chave);
  return (
    <div className="seg" role="group" aria-label={t(label)} data-key={chave} ref={ref}>
      {opcoes.map(([v, rotulo]) => (
        <button key={v} type="button" aria-pressed={v === valor} onClick={() => aoMudar(v)}>{t(rotulo)}</button>
      ))}
      <span className="ind" />
    </div>
  );
}

export const Vazio = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;

/**
 * Área com rolagem própria (tabela larga, prévia do CSV). Quando o conteúdo passa do tamanho, ela entra
 * no Tab com nome acessível, para quem usa teclado rolar com as setas (WCAG 2.1.1, axe
 * scrollable-region-focusable); sem rolagem, não vira uma parada a mais no Tab.
 * Nome: rotuloId (id do título que já existe na tela) ou rotulo (texto em pt, traduzido aqui).
 */
export function AreaRolavel({ rotulo, rotuloId, className = 'tw', estilo, como = 'div', children }: { rotulo?: string; rotuloId?: string; className?: string; estilo?: CSSProperties; como?: 'div' | 'pre'; children: ReactNode }) {
  const { t } = useIdioma();
  const ref = useRef<HTMLElement>(null);
  const [rola, setRola] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const medir = () => setRola(el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  const props = {
    className, style: estilo,
    ...(rola ? { tabIndex: 0, role: 'region', 'aria-label': rotulo ? t(rotulo) : undefined, 'aria-labelledby': rotulo ? undefined : rotuloId } : {}),
  };
  return como === 'pre'
    ? <pre ref={ref as RefObject<HTMLPreElement>} {...props}>{children}</pre>
    : <div ref={ref as RefObject<HTMLDivElement>} {...props}>{children}</div>;
}

/** Chip de nível (Normal, Atenção, Crítico, Desconectado). */
/**
 * Natureza do alerta (SP05, RF06 / RN08): falha do instrumento (STATUS_SENSOR_FAULT em ciclos seguidos,
 * aviso "Falha no sensor") ou anomalia real do equipamento (leitura válida fora do limite). Avisos de
 * comunicação, do cartão microSD e da gestão não são nenhum dos dois.
 */
export type NaturezaAlerta = 'sensor' | 'equipamento';
export function naturezaDoAlerta(a: { categoria?: string; medicao?: string }): NaturezaAlerta | null {
  if (a.categoria === 'sensor' || a.medicao === 'falha_sensor') return 'sensor';
  if (!a.categoria || a.categoria === 'comunicacao' || a.categoria === 'aviso' || a.medicao === 'cartao_sd' || a.medicao === 'comunicacao') return null;
  return 'equipamento';
}
const NATUREZA: Record<NaturezaAlerta, { t: string; i: NomeIcone; dica: string }> = {
  sensor: { t: 'Falha do sensor', i: 'cpu', dica: 'O instrumento falhou (desconectado ou com defeito): a leitura não é do equipamento e fica fora dos totais.' },
  equipamento: { t: 'Anomalia do equipamento', i: 'settings', dica: 'Leitura válida fora do limite: o equipamento precisa de atenção.' },
};
/** Tempo restante em mm:ss (h:mm:ss a partir de 1 hora: o prazo cadastrado vai até 24 h). */
export function tempoRestante(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const dois = (n: number) => String(n).padStart(2, '0');
  return h ? h + ':' + dois(m) + ':' + dois(ss) : dois(m) + ':' + dois(ss);
}

/**
 * Contador regressivo do escalonamento (SP05, RF08): enquanto o alerta aguarda a confirmação do técnico,
 * mostra quanto falta para ele subir para Crítico e ir ao coordenador, contando a partir do instante que
 * o servidor calculou (escalonaEm) no horário do servidor (lib/relogio). Ao confirmar o atendimento, some.
 * Ao chegar a zero, mostra "Prazo encerrado": o motor confere os prazos a cada 15 s, e até lá o técnico ainda
 * pode confirmar (ou está sem internet), então a tela não afirma um escalonamento que não aconteceu.
 * "Escalonado ao coordenador" só aparece quando o servidor devolve escalonado: true (a tela recarrega
 * sozinha com o evento em tempo real do escalonamento). Discreto: texto pequeno, sem fundo, para não
 * competir com o selo de severidade.
 */
export function ContadorEscalonamento({ a }: { a: { situacao: Situacao; escalonado?: boolean; escalonaEm?: string | null } }) {
  const fim = a.escalonaEm ? Date.parse(a.escalonaEm) : NaN;
  const contando = a.situacao === 'PENDENTE' && !a.escalonado && Number.isFinite(fim);
  const { t } = useIdioma();
  const [agora, setAgora] = useState(() => agoraServidor());
  useEffect(() => {
    if (!contando) return;
    setAgora(agoraServidor());
    const t = setInterval(() => setAgora(agoraServidor()), 1000);
    return () => clearInterval(t);
  }, [contando, fim]);
  if (a.situacao !== 'PENDENTE') return null;
  const restante = contando ? fim - agora : 0;
  if (a.escalonado) {
    return <span className="esc-cont esc-cont--fim"><Icone n="bell" cls="xs" />{t('Escalonado ao coordenador')}</span>;
  }
  if (contando && restante <= 0) {
    return (
      <span className="esc-cont esc-cont--perto" title={t('O prazo para confirmar acabou. Assim que a plataforma registrar, o alerta passa para Crítico e vai ao coordenador.')}>
        <Icone n="clock" cls="xs" />{t('Prazo encerrado')}
      </span>
    );
  }
  if (!contando) return null;
  const min = Math.ceil(restante / 60000);
  return (
    <span className={'esc-cont' + (restante <= 5 * 60000 ? ' esc-cont--perto' : '')} role="timer"
      aria-label={t('Sobe para Crítico e vai ao coordenador em ' + min + (min === 1 ? ' minuto' : ' minutos') + ', se ninguém confirmar o atendimento')}
      title={t('Tempo até o alerta subir para Crítico e ir ao coordenador, se ninguém confirmar o atendimento')}>
      <Icone n="clock" cls="xs" />{t('Escala em ')}<span className="num">{tempoRestante(restante)}</span>
    </span>
  );
}

/** Selo da natureza do alerta: texto, ícone e borda próprios (não só a cor). */
export function SeloNatureza({ a }: { a: { categoria?: string; medicao?: string } }) {
  const { t } = useIdioma();
  const n = naturezaDoAlerta(a);
  if (!n) return null;
  return <span className={'selo-nat selo-nat--' + n} title={t(NATUREZA[n].dica)}><Icone n={NATUREZA[n].i} cls="sm" />{t(NATUREZA[n].t)}</span>;
}

export function ChipNivel({ nivel }: { nivel: Nivel }) {
  const { t } = useIdioma();
  return <span className={'chip chip--' + nivel}><Icone n={LVL[nivel].i} cls="sm" />{t(LVL[nivel].t)}</span>;
}

/** Paginação do HydroVolt: "Exibindo X de Y", pontos e setas. */
export function Paginador({ pagina, paginas, exibidos, total, mudar }: { pagina: number; paginas: number; exibidos: number; total: number; mudar: (p: number) => void }) {
  const { t } = useIdioma();
  return (
    <div className="pager">
      <span>{t('Exibindo ' + exibidos + ' de ' + total)}</span>
      <div className="pg">
        {/* Os pontos mostram a página só pela cor e largura: o leitor de tela ouve "Página 1 de 3". */}
        <span className="sr">{t('Página ' + pagina + ' de ' + paginas)}</span>
        {paginas <= 10 ? (
          <span className="dots" aria-hidden="true">{Array.from({ length: paginas }, (_, i) => <i key={i} className={i + 1 === pagina ? 'on' : ''} />)}</span>
        ) : <span aria-hidden="true">{pagina} / {paginas}</span>}
        <button type="button" className="rb rb--line rb--sm" aria-label={t('Página anterior')} disabled={pagina <= 1} onClick={() => mudar(pagina - 1)}><Icone n="chevL" cls="sm" /></button>
        <button type="button" className="rb rb--line rb--sm" aria-label={t('Próxima página')} disabled={pagina >= paginas} onClick={() => mudar(pagina + 1)}><Icone n="chev" cls="sm" /></button>
      </div>
    </div>
  );
}

/** Cabeçalho da página (phead): título com as palavras animadas, trilha e ações. */
export function Cabecalho({ titulo, crumb, acoes, eyebrow }: { titulo: string; crumb: string; acoes?: ReactNode; eyebrow?: string }) {
  const { t } = useIdioma();
  return (
    <div className="phead">
      <div>
        {eyebrow ? <div className="ebw" style={{ marginBottom: 8 }}>{t(eyebrow)}</div> : null}
        <h2><Palavras texto={titulo} /></h2>
        <div className="crumb">{t('Portfólio')} <span className="sl" aria-hidden="true">/</span> {t('Sudeste')} <span className="sl" aria-hidden="true">/</span> {t(crumb)}</div>
      </div>
      {acoes ? <div className="actions">{acoes}</div> : null}
    </div>
  );
}

/**
 * Comportamento de diálogo modal (drawer): foca o primeiro campo ao abrir (uma vez só, mesmo que o
 * painel se atualize por trás), fecha com Esc, mantém o Tab dentro do diálogo e devolve o foco a quem
 * abriu. aoFechar fica num ref: uma função nova a cada render não reinicia nada.
 */
export function useDialogo(ref: { current: HTMLElement | null }, aoFechar: () => void, seletorInicial = 'input, select, textarea, button') {
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>(seletorInicial)?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { fechar.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const focaveis = [...ref.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      if (!focaveis.length) return;
      const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('keydown', tecla); anterior?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
