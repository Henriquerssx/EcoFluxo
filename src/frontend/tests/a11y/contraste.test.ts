// Contraste de cor (WCAG 1.4.3 e 1.4.11) conferido direto no CSS, porque o axe no jsdom não mede cor.
// Lê as variáveis de :root e as regras de app/hydrovolt.css (o tema único da plataforma, com as áreas
// escuras: cards escuros, arte do login, avisos) e confere os pares texto/fundo usados nas telas:
// - texto normal: 4,5:1;
// - texto grande (24 px, ou 18,66 px em negrito) e componentes de interface (borda de campo, anel de
//   foco, ícone que carrega informação): 3:1.
// Cada par aponta para a regra de onde vem a cor: mudar a cor no CSS muda o teste junto.
// Fora do teste: estados desabilitados (a WCAG não exige contraste de controle inativo), cores de
// gráficos (cada série também tem rótulo e tabela) e logos.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = join(__dirname, '..', '..');
const CSS = ['app/hydrovolt.css', 'app/globals.css'].map((f) => readFileSync(join(RAIZ, f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

const VARS: Record<string, string> = {};
for (const m of CSS.matchAll(/:root\{([^}]*)\}/g)) for (const d of m[1].matchAll(/--([\w-]+):([^;]+)/g)) VARS[d[1]] = d[2].trim();

/** Valor de uma propriedade na última regra com exatamente este seletor (ex.: regra('.tabs button', 'color')). */
function regra(seletor: string, prop: string): string {
  const esc = seletor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const achados = [...CSS.matchAll(new RegExp('(?:^|[}\\s])' + esc + '\\{([^}]*)\\}', 'g'))];
  for (const m of achados.reverse()) {
    const v = m[1].match(new RegExp('(?:^|;)' + prop + ':([^;]+)'));
    if (v) return v[1].trim();
  }
  return 'regra não encontrada no CSS: ' + seletor + ' { ' + prop + ' }'; // o par falha com esta mensagem
}

type RGBA = [number, number, number, number];
function cor(v: string): RGBA {
  let s = v.trim(), k = 0;
  while (/var\(--/.test(s) && k++ < 6) s = s.replace(/var\(--([\w-]+)\)/g, (_, n) => VARS[n] ?? '');
  s = s.replace(/!important/, '').trim();
  if (s === '#fff') s = '#ffffff';
  if (s === '#000') s = '#000000';
  const h = s.match(/^#([0-9a-f]{6})$/i);
  if (h) { const n = parseInt(h[1], 16); return [n >> 16, (n >> 8) & 255, n & 255, 1]; }
  const r = s.match(/^rgba?\(([^)]+)\)$/);
  if (r) { const p = r[1].split(',').map((x) => parseFloat(x)); return [p[0], p[1], p[2], p[3] ?? 1]; }
  throw new Error('Cor que o teste não sabe ler: ' + v + ' -> ' + s);
}
/** Cor translúcida sobre um fundo sólido. */
const sobre = (c: RGBA, fundo: RGBA): RGBA => [0, 1, 2].map((i) => c[i] * c[3] + fundo[i] * (1 - c[3])).concat(1) as RGBA;
const lum = (c: RGBA) => {
  const f = (x: number) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
function contraste(texto: string, fundo: string, fundoDoFundo = '#ffffff') {
  const b = sobre(cor(fundo), cor(fundoDoFundo)), t = sobre(cor(texto), b);
  const [a, c] = [lum(t), lum(b)].sort((x, y) => y - x);
  return (a + 0.05) / (c + 0.05);
}

const TEXTO = 4.5, GRANDE_OU_UI = 3;
const v = (n: string) => 'var(--' + n + ')';

// [onde aparece, cor do texto/elemento, fundo, mínimo, fundo atrás do fundo (quando ele é translúcido)]
const PARES: [string, string, string, number, string?][] = [
  // Texto base nas superfícies claras
  ...(['page', 'frame', 'card', 'panel', 'soft', 'soft-2', 'mist'] as const).flatMap((f) => [
    ['tinta principal em --' + f, v('ink'), v(f), TEXTO],
    ['tinta secundária em --' + f, v('ink-2'), v(f), TEXTO],
    ['texto apagado (--muted) em --' + f, v('muted'), v(f), TEXTO],
  ] as [string, string, string, number][]),
  // Cabeçalho, abas e navegação
  ['abas: texto da aba fora de foco', regra('.tabs button', 'color'), v('panel'), TEXTO],
  ['abas: aba ativa', regra('.tabs button.on', 'color'), regra('.ind', 'background'), TEXTO],
  ['abas: contador', regra('.tabs button .cnt', 'color'), regra('.tabs button .cnt', 'background'), TEXTO],
  ['abas: contador na aba ativa', regra('.tabs button.on .cnt', 'color'), regra('.tabs button.on .cnt', 'background'), TEXTO],
  ['sino: contador', regra('.ib .badge', 'color'), regra('.ib .badge', 'background'), TEXTO],
  ['avatar: iniciais (16 px, sobre o tom mais escuro do degradê)', '#ffffff', v('aqua'), GRANDE_OU_UI],
  ['menu lateral: item ativo', regra('.sitem.on', 'color'), regra('.sitem.on', 'background'), TEXTO],
  ['menu lateral: contagem no item ativo', regra('.sitem.on .meta', 'color'), regra('.sitem.on', 'background'), TEXTO],
  ['menu lateral: rótulo de seção', regra('.side .lbl', 'color'), v('frame'), TEXTO],
  ['trilha: separador', regra('.crumb .sl', 'color'), v('frame'), TEXTO],
  ['seletor de idioma', regra('.idioma', 'color'), v('frame'), TEXTO],
  ['barra do app de campo: item', regra('.mnav button', 'color'), '#ffffff', TEXTO],
  ['barra do app de campo: item ativo', regra('.mnav button.on', 'color'), regra('.mnav button.on', 'background'), TEXTO],
  ['link para pular ao conteúdo', regra('.pular', 'color'), regra('.pular', 'background'), TEXTO],
  // Botões e controles
  ['botão principal (vermelho)', regra('.btn--cta', 'color'), regra('.btn--cta', 'background'), TEXTO],
  ['botão principal ao passar o mouse', regra('.btn--cta', 'color'), regra('.btn--cta:hover', 'background'), TEXTO],
  ['botão de destaque (petróleo)', regra('.btn--accent', 'color'), regra('.btn--accent', 'background'), TEXTO],
  ['botão contornado', regra('.btn--outline', 'color'), regra('.btn--outline', 'background'), TEXTO],
  ['botão escuro', regra('.btn--dark', 'color'), regra('.btn--dark', 'background'), TEXTO],
  ['link vermelho', regra('a.red,.red-link', 'color'), v('frame'), TEXTO],
  ['link padrão', regra('a', 'color'), v('frame'), TEXTO],
  ['rótulo acima do campo', regra('.fld>span', 'color'), v('frame'), TEXTO],
  ['erro do campo', regra('.fld-erro', 'color'), v('frame'), TEXTO],
  ['aviso de Caps Lock', regra('.fld-caps', 'color'), v('frame'), TEXTO],
  ['botão com cara de texto (herda a cor)', v('ink'), v('soft'), TEXTO],
  ['texto de exemplo no campo (placeholder)', regra('.inp::placeholder', 'color'), regra('.inp', 'background'), TEXTO],
  ['borda do campo de texto (componente)', regra('.inp', 'border-color'), v('frame'), GRANDE_OU_UI],
  ['segmentado: opção fora de foco', regra('.seg button', 'color'), regra('.seg', 'background'), TEXTO],
  ['segmentado: opção escolhida', regra('.seg button[aria-pressed="true"]', 'color'), regra('.seg .ind', 'background'), TEXTO],
  ['filtro em chip escolhido', regra('.stchip[aria-pressed="true"]', 'color'), regra('.stchip[aria-pressed="true"]', 'background'), TEXTO],
  ['filtro em chip "atenção" escolhido', regra('.stchip--atencao[aria-checked="true"]', 'color'), regra('.stchip--atencao[aria-checked="true"]', 'background'), TEXTO],
  ['anel de foco sobre fundo claro', v('accent'), v('frame'), GRANDE_OU_UI],
  ['anel de foco sobre --page', v('accent'), v('page'), GRANDE_OU_UI],
  ['anel de foco sobre área escura', regra('.card--dark :focus-visible,.toast :focus-visible,.lart :focus-visible', 'outline-color'), v('deep'), GRANDE_OU_UI],
  // Estados (sempre com palavra e ícone)
  ['chip crítico', regra('.chip--critico', 'color'), regra('.chip--critico', 'background'), TEXTO],
  ['chip atenção', regra('.chip--atencao', 'color'), regra('.chip--atencao', 'background'), TEXTO],
  ['chip normal', regra('.chip--normal', 'color'), regra('.chip--normal', 'background'), TEXTO],
  ['chip desconectado', regra('.chip--desconectado', 'color'), v('soft-2'), TEXTO],
  ['chip escalonado', regra('.chip--esc', 'color'), regra('.chip--esc', 'background'), TEXTO],
  ['aviso de erro', regra('.err', 'color'), regra('.err', 'background'), TEXTO],
  ['informação (--info)', v('info'), v('info-bg'), TEXTO],
  ['status da conexão: online', regra('.rede', 'color'), regra('.rede', 'background'), TEXTO],
  ['status da conexão: offline', regra('.rede--off', 'color'), regra('.rede--off', 'background'), TEXTO],
  ['status da conexão: sincronizando', regra('.rede--sync', 'color'), regra('.rede--sync', 'background'), TEXTO],
  ['faixa de envios pendentes', regra('.conexao--pend', 'color'), regra('.conexao--pend', 'background'), TEXTO],
  ['faixa de envios: detalhe', regra('.conexao-tx span', 'color'), regra('.conexao--pend', 'background'), TEXTO],
  ['faixa sincronizado', regra('.conexao--ok', 'color'), regra('.conexao--ok', 'background'), TEXTO],
  ['aviso de alerta: rótulo crítico', regra('.atoast--critico .atoast-tx b', 'color'), regra('.atoast', 'background'), TEXTO],
  ['aviso de alerta: rótulo atenção', regra('.atoast--atencao .atoast-tx b', 'color'), regra('.atoast', 'background'), TEXTO],
  ['aviso de alerta: botão Ver (crítico)', regra('.atoast-ver', 'color'), regra('.atoast--critico .atoast-ver', 'background'), TEXTO],
  ['aviso rápido (rodapé)', regra('.toast', 'color'), regra('.toast', 'background'), TEXTO],
  ['etiqueta (eyebrow)', regra('.eyebrow,.ebw', 'color'), v('frame'), TEXTO],
  // Áreas escuras
  ['card escuro: texto', regra('.card--dark', 'color'), regra('.card--dark', 'background'), TEXTO],
  ['card escuro: legenda', regra('.card--dark .cap', 'color'), regra('.card--dark', 'background'), TEXTO],
  ['card escuro: unidade', regra('.card--dark .big small', 'color'), regra('.card--dark', 'background'), TEXTO],
  ['card escuro: rótulo do KPI', regra('.card--dark.kpi .lb', 'color'), regra('.card--dark', 'background'), TEXTO],
  ['card escuro: status do KPI', regra('.card--dark .kst', 'color'), regra('.card--dark', 'background'), TEXTO],
  ['dica flutuante', regra('.ctip', 'color'), regra('.ctip', 'background'), TEXTO],
  ['arte do login: texto', regra('.lart', 'color'), v('deep'), TEXTO],
  ['arte do login: etiqueta (aqua)', v('aqua-bright'), v('deep'), TEXTO],
];

describe('contraste das cores do tema (WCAG 1.4.3 e 1.4.11)', () => {
  it('lê as variáveis de cor de :root', () => {
    expect(Object.keys(VARS).length).toBeGreaterThan(20);
    expect(VARS.ink).toMatch(/^#/);
  });

  it.each(PARES)('%s', (_, texto, fundo, minimo, fundoDoFundo) => {
    const r = contraste(texto, fundo, fundoDoFundo);
    expect(Math.round(r * 100) / 100, texto + ' sobre ' + fundo + ' = ' + r.toFixed(2) + ':1').toBeGreaterThanOrEqual(minimo);
  });

  it('nenhuma regra com cor de texto e fundo sólidos na mesma declaração fica abaixo de 4,5:1', () => {
    const baixos: string[] = [];
    for (const m of CSS.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim(), corpo = m[2];
      if (/:disabled|\[disabled\]|::after|::before/.test(sel)) continue; // inativo ou decorativo
      const c = corpo.match(/(?:^|;)color:([^;]+)/), f = corpo.match(/(?:^|;)background(?:-color)?:([^;]+)/);
      if (!c || !f || /gradient|url\(|transparent|inherit|currentColor|none/.test(c[1] + f[1])) continue;
      if (/rgba\(|hsla\(/.test(f[1])) continue; // fundo translúcido: depende do que está atrás (pares explícitos acima)
      let r: number;
      try { r = contraste(c[1], f[1]); } catch { continue; }
      if (r < TEXTO) baixos.push(sel + ' = ' + r.toFixed(2) + ':1');
    }
    expect(baixos).toEqual([]);
  });
});
