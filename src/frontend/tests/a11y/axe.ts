// Auditoria automática de acessibilidade com axe-core (WCAG 2.0, 2.1 e 2.2, níveis A e AA).
//
// O que fica de fora no jsdom, e por quê:
// - color-contrast: o jsdom não calcula estilos nem cores de fundo reais (sem layout nem CSS aplicado),
//   então o axe não consegue medir. O contraste é conferido à parte em tests/a11y/contraste.test.ts,
//   direto nas variáveis de cor de app/hydrovolt.css.
// - target-size (2.5.8): precisa do tamanho renderizado; no jsdom tudo mede 0. Conferido no CSS e no
//   teste manual.
// Regras "best-practice" do axe (region, heading-order, landmark-one-main...) não entram no critério de
// falha: não são requisito WCAG. Ficam registradas no relatório do teste quando aparecem.
import axe from 'axe-core';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

export async function auditar(alvo: Element | Document = document): Promise<string[]> {
  const r = await axe.run(alvo, {
    runOnly: { type: 'tag', values: TAGS },
    rules: { 'color-contrast': { enabled: false }, 'target-size': { enabled: false } },
    resultTypes: ['violations'],
  });
  return r.violations.map((v) =>
    v.id + ' [' + (v.impact ?? '-') + '] ' + v.help + '\n' +
    v.nodes.map((n) => '    ' + n.target.join(' ') + '  ' + n.html.replace(/\s+/g, ' ').slice(0, 180)).join('\n'));
}
