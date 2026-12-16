// Geometria dos gráficos em SVG, iguais aos do painel original. Só cálculo (funções puras): o desenho é
// feito em JSX pelos componentes de components/Graficos.tsx, sem HTML em texto.

export function niceScale(v: number, n: number) {
  const c = [1, 2, 2.5, 4, 5, 8, 10], raw = Math.max(v, 1e-6) / n, p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = c.map((x) => x * p).find((x) => x >= raw - 1e-12) as number;
  return { max: step * n, step };
}

type Ponto = [number, number];
/**
 * Curva suave (Catmull-Rom convertida em Bézier) passando pelos pontos.
 * Com `yBase`, os pontos de controle não descem abaixo da linha de base: antes de uma subida brusca
 * a curva não "afunda" abaixo de zero (consumo negativo não existe).
 */
export function smooth(pts: Ponto[], yBase?: number) {
  if (pts.length < 3) return 'M' + pts.map((p) => p.join(',')).join(' L');
  let d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 0.18;
    const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t], c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    if (yBase !== undefined) { c1[1] = Math.min(c1[1], yBase); c2[1] = Math.min(c2[1], yBase); }
    d += ' C' + c1.map((v) => v.toFixed(1)).join(',') + ' ' + c2.map((v) => v.toFixed(1)).join(',') + ' ' + p2.map((v) => v.toFixed(1)).join(',');
  }
  return d;
}

export interface OpcoesLinha {
  labels: string[];
  values: number[];
  min: number;
  max: number;
  steps?: number;
  ml?: number;
  color?: string;
  extra?: { values: number[]; color: string; width?: number }[];
  hline?: { value: number; color: string };
  /** Linhas horizontais de referência (ex.: limites de atenção e crítico), tracejadas. */
  hlines?: { value: number; color: string }[];
  tickFmt: (t: number) => string;
  valFmt: (v: number) => string;
  aria: string;
}

/** Tudo o que o gráfico de linha desenha, já em coordenadas do viewBox W x H. */
export interface LayoutLinha {
  W: number;
  H: number;
  m: { l: number; r: number; t: number; b: number };
  iw: number;
  ih: number;
  n: number;
  color: string;
  /** Linhas de grade com o rótulo do eixo Y. */
  grade: { y: number; tracejado: boolean; rotulo: string }[];
  /** Rótulos do eixo X (um a cada `per` pontos, para não encavalar). */
  rotulosX: { x: number; ancora: 'start' | 'middle'; texto: string }[];
  /** Linha principal, área sob ela e séries extras. */
  linha: string;
  area: string;
  extras: { d: string; color: string; width: number }[];
  hline: { y: number; color: string } | null;
  hlines: { y: number; color: string }[];
  /** Índice do pico (onde a dica fica parada) e funções de posição. */
  pico: number;
  X: (i: number) => number;
  Y: (v: number) => number;
}

/** Calcula o gráfico de linha (com o pico marcado) para uma área de W x H pixels. */
export function layoutLinha(largura: number, altura: number, o: OpcoesLinha): LayoutLinha {
  const W = Math.max(200, largura), H = Math.max(200, altura);
  const m = { l: o.ml || 44, r: 14, t: 18, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b, n = o.values.length, lo = o.min, hi = o.max;
  const X = (i: number) => m.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw), Y = (v: number) => m.t + ih - ((v - lo) / (hi - lo)) * ih;
  const steps = o.steps || 4;
  const grade = Array.from({ length: steps + 1 }, (_, i) => {
    const t = lo + ((hi - lo) * i) / steps;
    return { y: Y(t), tracejado: i > 0, rotulo: o.tickFmt(t) };
  });
  const per = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 62))));
  const rotulosX = o.labels.flatMap((texto, i) => (i % per === 0 ? [{ x: X(i), ancora: (i === 0 ? 'start' : 'middle') as 'start' | 'middle', texto }] : []));
  const linha = smooth(o.values.map((v, i) => [X(i), Y(v)] as Ponto), Y(lo));
  const area = linha + ' L' + X(n - 1).toFixed(1) + ',' + Y(lo) + ' L' + X(0).toFixed(1) + ',' + Y(lo) + ' Z';
  const extras = (o.extra || []).map((x) => ({ d: smooth(x.values.map((v, i) => [X(i), Y(v)] as Ponto), Y(lo)), color: x.color, width: x.width || 2 }));
  let pico = 0;
  o.values.forEach((v, i) => { if (v > o.values[pico]) pico = i; });
  return {
    W, H, m, iw, ih, n, color: o.color || '#0B4A5A', grade, rotulosX, linha, area, extras,
    hline: o.hline ? { y: Y(o.hline.value), color: o.hline.color } : null,
    hlines: (o.hlines || []).map((h) => ({ y: Y(h.value), color: h.color })), pico, X, Y,
  };
}

/** Índice do ponto mais próximo do cursor (px em coordenadas do viewBox). */
export const indiceNoX = (l: LayoutLinha, px: number) => Math.max(0, Math.min(l.n - 1, Math.round(((px - l.m.l) / l.iw) * (l.n - 1))));

/** Medidor em arco com 24 segmentos (taxa de reconhecimento): as linhas de cada segmento. */
export function segmentosMedidor(pct: number) {
  const N = 24, on = Math.round((pct / 100) * N), cx = 120, cy = 124, r1 = 84, r2 = 112;
  const mix = (t: number) => { const a = [14, 143, 133], b = [61, 211, 196]; return 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(',') + ')'; };
  return Array.from({ length: N }, (_, i) => {
    const ang = Math.PI - ((i + 0.5) / N) * Math.PI, c = Math.cos(ang), s = Math.sin(ang);
    return {
      x1: (cx + r1 * c).toFixed(1), y1: (cy - r1 * s).toFixed(1), x2: (cx + r2 * c).toFixed(1), y2: (cy - r2 * s).toFixed(1),
      cor: i < on ? mix(on > 1 ? (i / (on - 1)) * 0.85 : 0) : '#E1E8EA',
    };
  });
}

/** Minigráfico usado nas respostas da Luna. */
export function sparkPath(v: number[], peak: number) {
  const W = 300, H = 70, mx = Math.max(...v), mn = Math.min(...v);
  const X = (i: number) => (i / (v.length - 1)) * W, Y = (x: number) => H - 6 - (mx === mn ? 0.5 : (x - mn) / (mx - mn)) * (H - 14);
  const dd = smooth(v.map((x, i) => [X(i), Y(x)] as Ponto));
  return { W, H, dd, pico: peak >= 0 ? { cx: X(peak), cy: Y(v[peak]) } : null };
}
