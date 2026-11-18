// Gráficos em SVG desenhados direto no elemento, iguais aos do painel original.

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

let gid = 0;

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
  tickFmt: (t: number) => string;
  valFmt: (v: number) => string;
  aria: string;
}

/** Desenha o gráfico de linha no host, com o ponto de pico marcado e a dica ao passar o mouse. */
export function desenharLinha(host: HTMLElement, o: OpcoesLinha) {
  const W = Math.max(200, host.clientWidth), H = Math.max(200, host.clientHeight);
  const m = { l: o.ml || 44, r: 14, t: 18, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b, n = o.values.length, lo = o.min, hi = o.max;
  const X = (i: number) => m.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw), Y = (v: number) => m.t + ih - ((v - lo) / (hi - lo)) * ih;
  const color = o.color || '#0B4A5A', id = 'lg' + ++gid;
  let g = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>';
  const steps = o.steps || 4;
  for (let i = 0; i <= steps; i++) {
    const t = lo + ((hi - lo) * i) / steps;
    g += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="#D3DBDE" stroke-dasharray="' + (i ? '3 4' : '0') + '"/><text x="' + (m.l - 10) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11.5" fill="#44575E" font-family="Source Code Pro, monospace">' + o.tickFmt(t) + '</text>';
  }
  const per = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 62))));
  o.labels.forEach((lb, i) => {
    if (i % per === 0) g += '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : 'middle') + '" font-size="11.5" fill="#44575E" font-family="Source Code Pro, monospace">' + esc(lb) + '</text>';
  });
  const pts = o.values.map((v, i) => [X(i), Y(v)] as Ponto), line = smooth(pts, Y(lo));
  g += '<path class="ar" d="' + line + ' L' + X(n - 1).toFixed(1) + ',' + Y(lo) + ' L' + X(0).toFixed(1) + ',' + Y(lo) + ' Z" fill="url(#' + id + ')"/>';
  (o.extra || []).forEach((x) => {
    g += '<path class="ln" pathLength="1" d="' + smooth(x.values.map((v, i) => [X(i), Y(v)] as Ponto), Y(lo)) + '" fill="none" stroke="' + x.color + '" stroke-width="' + (x.width || 2) + '" stroke-linecap="round"/>';
  });
  if (o.hline) g += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(o.hline.value) + '" y2="' + Y(o.hline.value) + '" stroke="' + o.hline.color + '" stroke-width="1.6" stroke-dasharray="6 5"/>';
  g += '<path class="ln" pathLength="1" d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2.8" stroke-linecap="round"/>';
  let mi = 0;
  o.values.forEach((v, i) => { if (v > o.values[mi]) mi = i; });
  g += '<line x1="' + X(mi) + '" x2="' + X(mi) + '" y1="' + Y(o.values[mi]) + '" y2="' + (m.t + ih) + '" stroke="' + color + '" stroke-dasharray="2 4" opacity=".6"/><circle cx="' + X(mi) + '" cy="' + Y(o.values[mi]) + '" r="6" fill="#fff" stroke="' + color + '" stroke-width="2.5"/>';
  g += '<g class="hv" style="display:none"><line y1="' + m.t + '" y2="' + (m.t + ih) + '" stroke="#0C1C22" stroke-dasharray="3 3"/><circle r="6" fill="' + color + '" stroke="#fff" stroke-width="3"/></g>';
  g += '<rect class="hit" x="' + m.l + '" y="0" width="' + iw + '" height="' + (H - m.b) + '" fill="transparent"/>';
  host.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(o.aria) + '">' + g + '</svg><div class="tip"></div>';
  const svg = host.querySelector('svg') as SVGSVGElement, hv = host.querySelector('.hv') as SVGGElement, tip = host.querySelector('.tip') as HTMLElement, hit = host.querySelector('.hit') as SVGRectElement;
  const place = (i: number) => {
    tip.innerHTML = esc(o.labels[i]) + '<b>' + o.valFmt(o.values[i]) + '</b>';
    const sx = host.clientWidth / W, sy = host.clientHeight / H;
    tip.style.left = Math.max(60, Math.min(host.clientWidth - 60, X(i) * sx)) + 'px';
    tip.style.top = Y(o.values[i]) * sy + 'px';
  };
  place(mi);
  const move = (ev: { clientX: number }) => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * (W / r.width);
    const i = Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / iw) * (n - 1))));
    hv.style.display = '';
    const l = hv.querySelector('line') as SVGLineElement;
    l.setAttribute('x1', String(X(i))); l.setAttribute('x2', String(X(i)));
    const c = hv.querySelector('circle') as SVGCircleElement;
    c.setAttribute('cx', String(X(i))); c.setAttribute('cy', String(Y(o.values[i])));
    place(i);
  };
  hit.addEventListener('mousemove', move);
  hit.addEventListener('touchstart', (e) => move(e.touches[0]), { passive: true });
  hit.addEventListener('mouseleave', () => { hv.style.display = 'none'; place(mi); });
}

/** Mesma série em forma de tabela (botão "Tabela"). */
export function desenharTabela(host: HTMLElement, o: { labels: string[]; series: number[][]; colA: string; cols: string[]; valFmt: (v: number) => string }) {
  let h = '<div class="tw" style="max-height:300px"><table class="tbl"><thead><tr><th>' + esc(o.colA) + '</th>' + o.cols.map((c) => '<th class="r">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>';
  o.labels.forEach((l, i) => { h += '<tr><td>' + esc(l) + '</td>' + o.series.map((s) => '<td class="r num">' + o.valFmt(s[i]) + '</td>').join('') + '</tr>'; });
  host.innerHTML = h + '</tbody></table></div>';
}

/** Medidor em arco com 24 segmentos (taxa de reconhecimento). */
export function gaugeSvg(pct: number) {
  const N = 24, on = Math.round((pct / 100) * N), cx = 120, cy = 124, r1 = 84, r2 = 112;
  const mix = (t: number) => { const a = [14, 143, 133], b = [61, 211, 196]; return 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(',') + ')'; };
  let g = '';
  for (let i = 0; i < N; i++) {
    const ang = Math.PI - ((i + 0.5) / N) * Math.PI, c = Math.cos(ang), s = Math.sin(ang);
    g += '<g class="seg-g" style="--d:' + i + '"><line x1="' + (cx + r1 * c).toFixed(1) + '" y1="' + (cy - r1 * s).toFixed(1) + '" x2="' + (cx + r2 * c).toFixed(1) + '" y2="' + (cy - r2 * s).toFixed(1) + '" stroke="' + (i < on ? mix(on > 1 ? (i / (on - 1)) * 0.85 : 0) : '#E1E8EA') + '" stroke-width="9" stroke-linecap="round"/></g>';
  }
  return g;
}

/** Minigráfico usado nas respostas da Luna. */
export function sparkPath(v: number[], peak: number) {
  const W = 300, H = 70, mx = Math.max(...v), mn = Math.min(...v);
  const X = (i: number) => (i / (v.length - 1)) * W, Y = (x: number) => H - 6 - (mx === mn ? 0.5 : (x - mn) / (mx - mn)) * (H - 14);
  const dd = smooth(v.map((x, i) => [X(i), Y(x)] as Ponto));
  return { W, H, dd, pico: peak >= 0 ? { cx: X(peak), cy: Y(v[peak]) } : null };
}
