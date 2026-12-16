'use client';
// Entrada da Luna (a cada carregamento da página): surge no centro com um pulo, cumprimenta, voa numa curva
// suave pela tela deixando um rastro de luz e pousa no canto, onde vira o botão flutuante.
// Quem prefere menos movimento não vê a animação.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { primeiroNome, usuarioAtual } from '@/lib/sessao';
import { LunaAvatar, type EstadoLuna } from './Avatar';
import { preferencias } from '@/lib/preferencias';
import { useIdioma } from '../IdiomaProvider';

let jaRodou = false;
// Frase da entrada conforme o perfil (o que a Luna faz por essa pessoa).
const FRASE: Record<string, string> = {
  gestor: 'Estou de olho nos ativos, nos alertas e no consumo.',
  consultor: 'Acompanho o consumo e a saúde dos dados de cada prédio.',
  tecnico: 'Posso dizer por onde começar a sua fila.',
  '': 'Estou de olho nas leituras da bancada.',
};

// Enquanto a Luna entra, a plataforma fica travada: sem clique, foco, teclado nem rolagem.
// O atributo inert cobre clique, foco e leitores de tela; a rolagem é bloqueada pelos eventos, sem
// esconder a barra (esconder faria o layout pular).
const TECLAS_ROLAGEM = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
const bloquear = (e: Event) => e.preventDefault();
const bloquearTecla = (e: KeyboardEvent) => { if (TECLAS_ROLAGEM.has(e.key)) e.preventDefault(); };
let travada = false;

function travar(sim: boolean) {
  if (travada === sim) return;
  travada = sim;
  for (const id of ['app', 'mind-root', 'voice-root']) document.getElementById(id)?.toggleAttribute('inert', sim);
  document.body.classList.toggle('luna-travada', sim);
  const op = sim ? 'addEventListener' : 'removeEventListener';
  window[op]('wheel', bloquear, { passive: false, capture: true } as AddEventListenerOptions);
  window[op]('touchmove', bloquear, { passive: false, capture: true } as AddEventListenerOptions);
  window[op]('keydown', bloquearTecla as EventListener, { capture: true });
  if (sim) (document.activeElement as HTMLElement | null)?.blur?.();
}

/** A entrada só roda com animação disponível e sem preferência por menos movimento. */
const podeAnimar = () => !!Element.prototype.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Elementos da entrada, já montados pelo React (sem HTML em texto). */
interface PecasIntro { voo: HTMLElement; luna: HTMLElement; fala: HTMLElement; rastros: HTMLElement[]; T: number; aoParar: () => void }

/** Anima a entrada; `fim` é chamado uma vez, ao terminar, ao falhar ou pela garantia de 7 s. */
async function animarIntro({ voo, luna, fala, rastros, T, aoParar }: PecasIntro, fim: () => void) {
  const W = innerWidth, H = innerHeight, FAB = 58;
  luna.style.setProperty('--s', T + 'px');
  // Garantia: se a aba ficar em segundo plano e a animação não terminar, o botão aparece mesmo assim.
  setTimeout(fim, 7000);

  // Centros (em px) do ponto de partida e do botão no canto.
  const c0 = { x: W / 2, y: H / 2 - 40 }, c3 = { x: W - 28 - FAB / 2, y: H - 28 - FAB / 2 };
  const k = FAB / T;
  const pos = (cx: number, cy: number, s: number, r: number) =>
    'translate(' + (cx - T / 2).toFixed(1) + 'px,' + (cy - T / 2).toFixed(1) + 'px) scale(' + s.toFixed(3) + ') rotate(' + r.toFixed(2) + 'deg)';
  fala.style.top = c0.y + T / 2 + 22 + 'px';
  try {
    // 1. Surge com um pulo elástico.
    await voo.animate([
      { transform: pos(c0.x, c0.y + 60, 0.25, -8), opacity: 0 },
      { transform: pos(c0.x, c0.y - 6, 1.06, 2), opacity: 1, offset: 0.65 },
      { transform: pos(c0.x, c0.y, 1, 0), opacity: 1 },
    ], { duration: 750, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'forwards' }).finished;
    // 2. Cumprimenta: o balão entra e ela balança de leve.
    fala.animate([{ opacity: 0, transform: 'translate(-50%,14px) scale(.96)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    await voo.animate([
      { transform: pos(c0.x, c0.y, 1, 0) },
      { transform: pos(c0.x, c0.y - 7, 1.02, -3), offset: 0.3 },
      { transform: pos(c0.x, c0.y + 2, 1, 2.5), offset: 0.65 },
      { transform: pos(c0.x, c0.y, 1, 0) },
    ], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' }).finished;
    aoParar();
    fala.animate([{ opacity: 1, transform: 'translate(-50%,0)' }, { opacity: 0, transform: 'translate(-50%,-10px)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
    // 3. Voa numa curva de Bézier: amostras com aceleração suave, escala diminuindo e inclinação na direção do movimento.
    const c1 = { x: W * 0.08, y: H * 0.12 }, c2 = { x: W * 0.78, y: H * 0.02 };
    const bez = (u: number, a: number, b: number, c: number, d: number) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u ** 2 * c + u ** 3 * d;
    const suave = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
    const N = 72, quadros: Keyframe[] = [], centros: { x: number; y: number }[] = [];
    let px = c0.x, py = c0.y;
    for (let i = 0; i <= N; i++) {
      const u = suave(i / N), x = bez(u, c0.x, c1.x, c2.x, c3.x), y = bez(u, c0.y, c1.y, c2.y, c3.y);
      const dx = x - px, dy = y - py;
      const incl = i === 0 || i === N ? 0 : Math.max(-16, Math.min(16, Math.atan2(dy, Math.abs(dx) + 1) * 18 * Math.sign(dx || 1)));
      quadros.push({ transform: pos(x, y, 1 + (k - 1) * u, incl), offset: i / N });
      centros.push({ x, y });
      px = x; py = y;
    }
    const DUR = 1700;
    rastros.forEach((r, j) => {
      const tam = Math.max(14, T * (0.32 - j * 0.07)), atraso = 70 + j * 70;
      r.style.width = r.style.height = tam + 'px';
      r.animate(
        centros.map((c, i) => ({
          transform: 'translate(' + (c.x - tam / 2).toFixed(1) + 'px,' + (c.y - tam / 2).toFixed(1) + 'px) scale(' + (1 - (i / N) * 0.6).toFixed(2) + ')',
          opacity: i === 0 || i === N ? 0 : 0.55 - j * 0.15,
          offset: i / N,
        })),
        { duration: DUR, delay: atraso, easing: 'linear', fill: 'forwards' },
      );
    });
    await voo.animate(quadros, { duration: DUR, easing: 'linear', fill: 'forwards' }).finished;
    // 4. Pousa com um leve achatamento e vira o botão.
    await voo.animate([
      { transform: pos(c3.x, c3.y, k, 0) },
      { transform: pos(c3.x, c3.y + 3, k * 1.12, 0) + ' scaleY(.86)', offset: 0.4 },
      { transform: pos(c3.x, c3.y, k, 0) },
    ], { duration: 360, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'forwards' }).finished;
  } catch {
    /* animação cancelada: o botão aparece mesmo assim */
  }
  fim();
}

/**
 * Dispara a entrada 700 ms depois de montar, a menos que a conversa já esteja aberta (/#luna).
 * A plataforma trava já na montagem, para ninguém começar a interagir e ser interrompido pela entrada.
 */
export function IntroLuna() {
  const { t } = useIdioma();
  // Entrada em curso: tamanho da Luna e nome usado no cumprimento (lidos no momento em que ela entra).
  const [intro, setIntro] = useState<{ T: number; nome: string; perfil: string } | null>(null);
  const [estado, setEstado] = useState<EstadoLuna>('happy');
  const voo = useRef<HTMLDivElement>(null), fala = useRef<HTMLDivElement>(null), rastros = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    // Sem entrada se a pessoa desligou nos ajustes da Luna (nesse caso a plataforma também não trava).
    if (jaRodou || location.hash === '#luna' || !podeAnimar() || !preferencias().entrada) return;
    travar(true);
    const t = setTimeout(() => {
      // No celular do técnico, a Luna fica na barra inferior do app de campo: sem a entrada animada,
      // que travaria a tela de quem está em atendimento.
      const appDeCampo = !!document.querySelector('.app--tecnico') && matchMedia('(max-width:720px)').matches;
      if (jaRodou || appDeCampo || document.querySelector('.mind')) { travar(false); return; }
      jaRodou = true;
      if (!podeAnimar()) { travar(false); return; }
      const u = usuarioAtual();
      setIntro({ T: Math.round(Math.min(150, innerWidth * 0.32)), nome: preferencias().tratamento || primeiroNome(u), perfil: u?.perfil ?? '' });
    }, 700);
    return () => { clearTimeout(t); if (!jaRodou) travar(false); };
  }, []);

  // Com os elementos na tela, roda a animação; ao terminar, tira a entrada e libera a plataforma.
  useEffect(() => {
    if (!intro) return;
    const v = voo.current, f = fala.current, luna = v?.querySelector<HTMLElement>('.luna');
    let terminou = false, montado = true;
    const fim = () => {
      if (terminou) return;
      terminou = true;
      if (montado) setIntro(null);
      travar(false);
      document.body.classList.remove('luna-intro-on');
      document.body.classList.add('luna-chegou');
      setTimeout(() => document.body.classList.remove('luna-chegou'), 800);
    };
    if (!v || !f || !luna) { fim(); return; }
    document.body.classList.add('luna-intro-on');
    void animarIntro({ voo: v, luna, fala: f, rastros: rastros.current.filter((r): r is HTMLSpanElement => !!r), T: intro.T, aoParar: () => { if (montado) setEstado('idle'); } }, fim);
    return () => { montado = false; fim(); };
  }, [intro]);

  if (!intro) return null;
  return createPortal(
    <div className="luna-intro" aria-hidden="true">
      {[0, 1, 2].map((j) => <span key={j} className="luna-rastro" ref={(el) => { rastros.current[j] = el; }} />)}
      <div className="luna-voo" ref={voo} style={{ width: intro.T, height: intro.T }}><LunaAvatar tam="fab" estado={estado} /></div>
      <div className="luna-fala" ref={fala}>
        {t('Oi, ' + intro.nome)}{t('! Eu sou a')} <b>Luna</b>.<small>{t(FRASE[intro.perfil] ?? FRASE[''])}</small>
      </div>
    </div>,
    document.body,
  );
}
