'use client';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Consumo } from '@/lib/tipos';
import { indiceNoX, layoutLinha, niceScale, segmentosMedidor, type OpcoesLinha } from '@/lib/graficos';
import { fAuto, fDec, fInt } from '@/lib/formato';
import { AreaRolavel } from './ui';
import { useIdioma } from './IdiomaProvider';

/** Unidade do gráfico de energia: Wh quando todas as horas ficam abaixo de 1 kWh (caso da bancada). */
export const unidadeEnergia = (e: Consumo) => (Math.max(...e.porHora.flatMap((p) => [p.valor, p.anterior])) < 1 ? 'Wh' : 'kWh');

/** Unidade do gráfico de água: litros quando todas as horas ficam abaixo de 1 m³ (caso da bancada). */
export const unidadeAgua = (a: Consumo) => (Math.max(...a.porHora.flatMap((p) => [p.valor, p.anterior])) < 1 ? 'L' : 'm³');

/** Consumo de energia por hora: hoje x 24 h anteriores, em gráfico ou tabela. */
export function GraficoEnergia({ e, tabela }: { e: Consumo; tabela: boolean }) {
  return <GraficoConsumo c={e} tipo="energia" tabela={tabela} />;
}

/** Tamanho do elemento em pixels, medido antes da pintura e de novo 120 ms depois de redimensionar a janela. */
export function useTamanho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [tam, setTam] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const medir = () => { const h = ref.current; if (h) setTam((t) => (t && t.w === h.clientWidth && t.h === h.clientHeight ? t : { w: h.clientWidth, h: h.clientHeight })); };
    medir();
    let t: ReturnType<typeof setTimeout>;
    const r = () => { clearTimeout(t); t = setTimeout(medir, 120); };
    window.addEventListener('resize', r);
    return () => { clearTimeout(t); window.removeEventListener('resize', r); };
  }, []);
  return [ref, tam] as const;
}

const FONTE_EIXO = { fontSize: 11.5, fill: '#44575E', fontFamily: 'Source Code Pro, monospace' };

/** Gráfico de linha em SVG com o pico marcado e a dica ao passar o mouse (ou tocar). */
export function GraficoLinha({ o, largura, altura }: { o: OpcoesLinha; largura: number; altura: number }) {
  const { t } = useIdioma();
  const gid = 'lg' + useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const l = layoutLinha(largura, altura, o);
  const i = hover !== null && hover < l.n ? hover : l.pico;
  const mover = (clientX: number) => {
    const svg = svgRef.current; if (!svg) return;
    const r = svg.getBoundingClientRect();
    setHover(indiceNoX(l, (clientX - r.left) * (l.W / r.width)));
  };
  // A dica acompanha o tamanho real do elemento (o SVG estica com preserveAspectRatio="none").
  const sx = largura / l.W, sy = altura / l.H;
  const base = l.m.t + l.ih;
  return (
    <>
      <svg ref={svgRef} viewBox={'0 0 ' + l.W + ' ' + l.H} preserveAspectRatio="none" role="img" aria-label={t(o.aria)}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={l.color} stopOpacity=".28" />
            <stop offset="1" stopColor={l.color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {l.grade.map((g, k) => (
          <g key={'g' + k}>
            <line x1={l.m.l} x2={l.W - l.m.r} y1={g.y} y2={g.y} stroke="#D3DBDE" strokeDasharray={g.tracejado ? '3 4' : '0'} />
            <text x={l.m.l - 10} y={g.y + 4} textAnchor="end" {...FONTE_EIXO}>{t(g.rotulo)}</text>
          </g>
        ))}
        {l.rotulosX.map((r, k) => <text key={'x' + k} x={r.x} y={l.H - 6} textAnchor={r.ancora} {...FONTE_EIXO}>{t(r.texto)}</text>)}
        <path className="ar" d={l.area} fill={'url(#' + gid + ')'} />
        {l.extras.map((x, k) => <path key={'e' + k} className="ln" pathLength={1} d={x.d} fill="none" stroke={x.color} strokeWidth={x.width} strokeLinecap="round" />)}
        {l.hline ? <line x1={l.m.l} x2={l.W - l.m.r} y1={l.hline.y} y2={l.hline.y} stroke={l.hline.color} strokeWidth="1.6" strokeDasharray="6 5" /> : null}
        {l.hlines.map((h, k) => <line key={'h' + k} x1={l.m.l} x2={l.W - l.m.r} y1={h.y} y2={h.y} stroke={h.color} strokeWidth="1.6" strokeDasharray="6 5" />)}
        <path className="ln" pathLength={1} d={l.linha} fill="none" stroke={l.color} strokeWidth="2.8" strokeLinecap="round" />
        <line x1={l.X(l.pico)} x2={l.X(l.pico)} y1={l.Y(o.values[l.pico])} y2={base} stroke={l.color} strokeDasharray="2 4" opacity=".6" />
        <circle cx={l.X(l.pico)} cy={l.Y(o.values[l.pico])} r="6" fill="#fff" stroke={l.color} strokeWidth="2.5" />
        <g className="hv" style={hover === null ? { display: 'none' } : undefined}>
          <line x1={l.X(i)} x2={l.X(i)} y1={l.m.t} y2={base} stroke="#0C1C22" strokeDasharray="3 3" />
          <circle cx={l.X(i)} cy={l.Y(o.values[i])} r="6" fill={l.color} stroke="#fff" strokeWidth="3" />
        </g>
        <rect className="hit" x={l.m.l} y="0" width={l.iw} height={l.H - l.m.b} fill="transparent"
          onMouseMove={(ev) => mover(ev.clientX)} onTouchStart={(ev) => mover(ev.touches[0].clientX)} onMouseLeave={() => setHover(null)} />
      </svg>
      {/* Valor do ponto sob o cursor: repete o que o gráfico mostra; quem usa leitor de tela tem o resumo no aria-label e a tabela. */}
      <div className="tip" aria-hidden="true" style={{ left: Math.max(60, Math.min(largura - 60, l.X(i) * sx)) + 'px', top: l.Y(o.values[i]) * sy + 'px' }}>
        {t(o.labels[i])}<b>{t(o.valFmt(o.values[i]))}</b>
      </div>
    </>
  );
}

/** Mesma série em forma de tabela (botão "Tabela"). */
/** legenda: título da tabela para o leitor de tela (caption) e nome da área com rolagem; texto em pt. */
export function TabelaSerie({ labels, series, colA, cols, valFmt, legenda }: { labels: string[]; series: number[][]; colA: string; cols: string[]; valFmt: (v: number) => string; legenda?: string }) {
  const { t } = useIdioma();
  return (
    <AreaRolavel rotulo={legenda ?? colA} estilo={{ maxHeight: 300 }}>
      <table className="tbl">
        {legenda ? <caption className="sr">{t(legenda)}</caption> : null}
        <thead><tr><th scope="col">{t(colA)}</th>{cols.map((c) => <th key={c} scope="col" className="r">{t(c)}</th>)}</tr></thead>
        <tbody>
          {labels.map((lb, i) => (
            <tr key={i}><td>{t(lb)}</td>{series.map((s, k) => <td key={k} className="r num">{t(valFmt(s[i]))}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </AreaRolavel>
  );
}

/** Consumo por hora de energia ou de água (últimas 24 h x 24 h anteriores), em gráfico ou tabela. */
export function GraficoConsumo({ c: e, tipo, tabela }: { c: Consumo; tipo: 'energia' | 'agua'; tabela: boolean }) {
  const [host, tam] = useTamanho<HTMLDivElement>();
  const un = tipo === 'energia' ? unidadeEnergia(e) : unidadeAgua(e), k = un === 'Wh' || un === 'L' ? 1000 : 1;
  const lab = e.porHora.map((x) => x.rotulo), hoje = e.porHora.map((x) => x.valor * k), ant = e.porHora.map((x) => x.anterior * k);
  let conteudo = null;
  if (tabela) {
    conteudo = <TabelaSerie labels={lab} series={[hoje, ant]} colA="Hora" cols={['Últimas 24 h (' + un + ')', '24 h anteriores (' + un + ')']} valFmt={(v) => fDec(v, 3)}
      legenda={tipo === 'energia' ? 'Consumo de energia por hora' : 'Consumo de água por hora'} />;
  } else if (tam) {
    // Sem consumo nenhum, a escala começa em 1 para os rótulos do eixo não ficarem todos em zero.
    const sc = niceScale(Math.max(Math.max(...hoje), Math.max(...ant), 1) * 1.08, 4);
    conteudo = (
      <GraficoLinha largura={tam.w} altura={tam.h} o={{
        labels: lab, values: hoje, min: 0, max: sc.max, steps: 4, ml: 52, color: tipo === 'energia' ? '#0B4A5A' : '#0E8F85',
        extra: [{ values: ant, color: '#738891', width: 2 }],
        tickFmt: (v) => fAuto(v), valFmt: (v) => fAuto(v) + ' ' + un,
        aria: 'Consumo de ' + (tipo === 'energia' ? 'energia' : 'água') + ' por hora; pico de ' + fAuto(e.pico.valor * k) + ' ' + un + ' às ' + e.pico.rotulo,
      }} />
    );
  }
  return <div className="chart" data-chart="e24" style={{ height: 270 }} ref={host}>{conteudo}</div>;
}

/** Medidor de reconhecimento (arco de 24 segmentos). */
export function Medidor({ pct, big, sub }: { pct: number; big: string; sub: string }) {
  const { t } = useIdioma();
  return (
    <div className="gauge">
      <svg viewBox="0 0 240 132" role="img" aria-label={t(big + ' ' + sub)}>
        {segmentosMedidor(pct).map((s, i) => (
          <g key={i} className="seg-g" style={{ '--d': i } as CSSProperties}>
            <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.cor} strokeWidth="9" strokeLinecap="round" />
          </g>
        ))}
      </svg>
      <div className="val"><b>{t(big)}</b><span>{t(sub)}</span></div>
    </div>
  );
}

/** Número que conta de zero até o valor quando o painel anima (gatilho muda). */
export function Contador({ valor, dec = 0, gatilho, texto: textoPt }: { valor: number; dec?: number; gatilho: number; texto: string }) {
  // O texto é escrito direto no elemento (a contagem anima fora do React): já sai no idioma da tela.
  const { t } = useIdioma();
  const texto = t(textoPt);
  const tr = useRef(t);
  tr.current = t;
  const ref = useRef<HTMLSpanElement>(null);
  const animando = useRef(false);
  const ultimo = useRef(texto);
  ultimo.current = texto;
  useLayoutEffect(() => {
    if (!animando.current && ref.current) ref.current.textContent = texto;
  }, [texto]);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !gatilho) return;
    // Movimento reduzido (WCAG 2.3.3): mostra o valor final, sem a contagem.
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = ultimo.current; return; }
    const f = (v: number) => tr.current(dec ? fDec(v, dec) : fInt(v));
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
