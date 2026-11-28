'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Consumo } from '@/lib/tipos';
import { desenharLinha, desenharTabela, gaugeSvg, niceScale } from '@/lib/graficos';
import { fAuto, fDec, fInt } from '@/lib/formato';

/** Unidade do gráfico de energia: Wh quando todas as horas ficam abaixo de 1 kWh (caso da bancada). */
export const unidadeEnergia = (e: Consumo) => (Math.max(...e.porHora.flatMap((p) => [p.valor, p.anterior])) < 1 ? 'Wh' : 'kWh');

/** Unidade do gráfico de água: litros quando todas as horas ficam abaixo de 1 m³ (caso da bancada). */
export const unidadeAgua = (a: Consumo) => (Math.max(...a.porHora.flatMap((p) => [p.valor, p.anterior])) < 1 ? 'L' : 'm³');

/** Consumo de energia por hora: hoje x 24 h anteriores, em gráfico ou tabela. O SVG é desenhado no elemento. */
export function GraficoEnergia({ e, tabela }: { e: Consumo; tabela: boolean }) {
  return <GraficoConsumo c={e} tipo="energia" tabela={tabela} />;
}

/** Consumo por hora de energia ou de água (últimas 24 h x 24 h anteriores), em gráfico ou tabela. */
export function GraficoConsumo({ c: e, tipo, tabela }: { c: Consumo; tipo: 'energia' | 'agua'; tabela: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const desenhar = useRef<() => void>(() => {});
  desenhar.current = () => {
    const h = host.current; if (!h) return;
    const un = tipo === 'energia' ? unidadeEnergia(e) : unidadeAgua(e), k = un === 'Wh' || un === 'L' ? 1000 : 1;
    const lab = e.porHora.map((x) => x.rotulo), hoje = e.porHora.map((x) => x.valor * k), ant = e.porHora.map((x) => x.anterior * k);
    if (tabela) { desenharTabela(h, { labels: lab, series: [hoje, ant], colA: 'Hora', cols: ['Últimas 24 h (' + un + ')', '24 h anteriores (' + un + ')'], valFmt: (v) => fDec(v, 3) }); return; }
    // Sem consumo nenhum, a escala começa em 1 para os rótulos do eixo não ficarem todos em zero.
    const sc = niceScale(Math.max(Math.max(...hoje), Math.max(...ant), 1) * 1.08, 4);
    desenharLinha(h, {
      labels: lab, values: hoje, min: 0, max: sc.max, steps: 4, ml: 52, color: tipo === 'energia' ? '#0B4A5A' : '#0E8F85',
      extra: [{ values: ant, color: '#738891', width: 2 }],
      tickFmt: (t) => fAuto(t), valFmt: (v) => fAuto(v) + ' ' + un,
      aria: 'Consumo de ' + (tipo === 'energia' ? 'energia' : 'água') + ' por hora; pico de ' + fAuto(e.pico.valor * k) + ' ' + un + ' às ' + e.pico.rotulo,
    });
  };
  useLayoutEffect(() => desenhar.current(), [e, tabela]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const r = () => { clearTimeout(t); t = setTimeout(() => desenhar.current(), 120); };
    window.addEventListener('resize', r);
    return () => { clearTimeout(t); window.removeEventListener('resize', r); };
  }, []);
  return <div className="chart" data-chart="e24" style={{ height: 270 }} ref={host} />;
}

/** Medidor de reconhecimento (arco de 24 segmentos). */
export function Medidor({ pct, big, sub }: { pct: number; big: string; sub: string }) {
  return (
    <div className="gauge">
      <svg viewBox="0 0 240 132" role="img" aria-label={big + ' ' + sub} dangerouslySetInnerHTML={{ __html: gaugeSvg(pct) }} />
      <div className="val"><b>{big}</b><span>{sub}</span></div>
    </div>
  );
}

/** Número que conta de zero até o valor quando o painel anima (gatilho muda). */
export function Contador({ valor, dec = 0, gatilho, texto }: { valor: number; dec?: number; gatilho: number; texto: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const animando = useRef(false);
  const ultimo = useRef(texto);
  ultimo.current = texto;
  useLayoutEffect(() => {
    if (!animando.current && ref.current) ref.current.textContent = texto;
  }, [texto]);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !gatilho) return;
    const f = (v: number) => (dec ? fDec(v, dec) : fInt(v));
    const t0 = performance.now(), Dur = 1100;
    let raf = 0;
    animando.current = true;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / Dur), k = 1 - Math.pow(1 - p, 3);
      el.textContent = f(valor * k);
      if (p < 1) raf = requestAnimationFrame(step);
      else { animando.current = false; el.textContent = ultimo.current; }
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); animando.current = false; el.textContent = ultimo.current; };
    // Só quando o painel pede animação.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gatilho]);
  return <span data-count={valor} data-dec={dec || undefined} ref={ref} suppressHydrationWarning />;
}
