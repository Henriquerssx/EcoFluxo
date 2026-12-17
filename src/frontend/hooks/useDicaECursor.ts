'use client';
// Efeitos de ponteiro da página inteira: a dica flutuante dos elementos com data-tip (ex.: mapa de
// ocorrências) e o olhar da Luna seguindo o cursor (desligável em "Seguir o cursor" nos ajustes).
// A dica também aparece com o foco do teclado e some com Esc (WCAG 1.4.13 e 2.1.1).
import { useEffect } from 'react';
import { preferencias, usePreferencias } from '@/lib/preferencias';

export function useDicaECursor() {
  useEffect(() => {
    let tip: HTMLDivElement | null = null;
    const tirar = () => { if (tip) { tip.remove(); tip = null; } };
    const over = (e: Event) => {
      const t = (e.target as Element).closest?.<HTMLElement>('[data-tip]');
      tirar();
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
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') tirar(); };
    document.addEventListener('mouseover', over);
    document.addEventListener('focusin', over);
    document.addEventListener('focusout', tirar);
    document.addEventListener('keydown', esc);
    document.addEventListener('pointermove', move);
    return () => {
      document.removeEventListener('mouseover', over); document.removeEventListener('focusin', over); document.removeEventListener('focusout', tirar);
      document.removeEventListener('keydown', esc); document.removeEventListener('pointermove', move); cancelAnimationFrame(olhar); tirar();
    };
  }, []);

  // Com "Seguir o cursor" desligado nos ajustes da Luna, os olhos voltam para o centro.
  const { seguirCursor } = usePreferencias();
  useEffect(() => {
    if (seguirCursor) return;
    document.querySelectorAll<HTMLElement>('.luna').forEach((l) => { l.style.removeProperty('--lx'); l.style.removeProperty('--ly'); });
  }, [seguirCursor]);
}
