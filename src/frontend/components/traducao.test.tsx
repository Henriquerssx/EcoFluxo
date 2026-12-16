// Tradução integrada ao React: a regra "quem renderiza traduz" e a varredura de textos fixos sem t().
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { IdiomaProvider, useIdioma } from './IdiomaProvider';
import { Cabecalho, ChipNivel, Paginador, Rb, Segmentado } from './ui';
import { Medidor } from './Graficos';

afterEach(() => { cleanup(); localStorage.clear(); document.documentElement.lang = 'pt-BR'; });

async function emIngles(no: React.ReactNode) {
  localStorage.setItem('ecofluxo.idioma', 'en');
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(<IdiomaProvider>{no}</IdiomaProvider>); });
  return r;
}

describe('IdiomaProvider', () => {
  it('lê a escolha salva, ajusta o lang do <html> e troca de volta para pt', async () => {
    function Teste() {
      const { t, mudarIdioma } = useIdioma();
      return <button onClick={() => mudarIdioma('pt')}>{t('Fechar')}</button>;
    }
    await emIngles(<Teste />);
    expect(screen.getByRole('button').textContent).toBe('Close');
    expect(document.documentElement.lang).toBe('en');
    await act(async () => { screen.getByRole('button').click(); });
    expect(screen.getByRole('button').textContent).toBe('Fechar');
    expect(localStorage.getItem('ecofluxo.idioma')).toBe('pt');
    expect(document.documentElement.lang).toBe('pt-BR');
  });

  it('fora do provedor fica em pt', () => {
    function Teste() { return <span>{useIdioma().t('Fechar')}</span>; }
    render(<Teste />);
    expect(screen.getByText('Fechar')).toBeTruthy();
  });
});

describe('regra única: quem renderiza traduz (props em pt)', () => {
  it('componentes de ui.tsx traduzem as próprias props', async () => {
    const { container } = await emIngles(
      <>
        <Rb icone="x" label="Fechar" />
        <Segmentado chave="s" valor="a" opcoes={[['a', 'Crítico']]} label="Fechar" aoMudar={() => {}} />
        <Cabecalho titulo="Fechar" crumb="Crítico" />
        <ChipNivel nivel="critico" />
        <Paginador pagina={1} paginas={2} exibidos={8} total={20} mudar={() => {}} />
        <Medidor pct={50} big="50%" sub="Crítico" />
      </>,
    );
    expect(container.querySelector('.rb')?.getAttribute('aria-label')).toBe('Close');
    expect(container.querySelector('.seg')?.getAttribute('aria-label')).toBe('Close');
    expect(container.querySelector('.seg button')?.textContent).toBe('Critical');
    expect(container.querySelector('.crumb')?.textContent).toContain('Portfolio');
    expect(container.querySelector('.crumb')?.textContent).toContain('Critical');
    expect(container.querySelector('h2')?.textContent).toBe('Close');
    expect(container.querySelector('.chip')?.textContent).toBe('Critical');
    expect(container.querySelector('.pager span')?.textContent).toBe('Showing 8 of 20');
    expect(container.querySelector('[aria-label="Previous page"]')).not.toBeNull();
    expect(container.querySelector('.gauge .val span')?.textContent).toBe('Critical');
  });
});

// Varredura: textos fixos em JSX e atributos acessíveis escritos como literal (sem passar por t()).
// Nomes próprios e marcas ficam de fora (lista abaixo). Pega o caso comum (texto e tag na mesma linha).
const PERMITIDOS = new Set(['EcoFluxo', 'Luna', 'en', 'pt', 'Idioma / Language']);
const RAIZ = join(__dirname, '..');
function tsx(dir: string, lista: string[] = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) tsx(p, lista);
    else if (p.endsWith('.tsx') && !p.endsWith('.test.tsx')) lista.push(p);
  }
  return lista;
}

describe('varredura de textos sem t()', () => {
  it('nenhum texto fixo de JSX ou atributo acessível literal fica sem tradução', () => {
    const achados: string[] = [];
    // Texto entre tags: começa com letra e não tem cara de código (sem =, parênteses, aspas, ponto e vírgula).
    const TEXTO = /(?<![=\-])>\s*([A-Za-zÀ-ÿ“][^<>{}=()'";]*?)\s*</g;
    const ATRIB = /\b(aria-label|placeholder|title|data-tip|alt)="([^"]*[A-Za-zÀ-ÿ][^"]*)"/g;
    for (const p of [...tsx(join(RAIZ, 'components')), ...tsx(join(RAIZ, 'app'))]) {
      readFileSync(p, 'utf8').split(/\r?\n/).forEach((l, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
        for (const m of l.matchAll(TEXTO)) if (!PERMITIDOS.has(m[1].trim())) achados.push(p.slice(RAIZ.length) + ':' + (i + 1) + ' ' + m[1].trim());
        for (const m of l.matchAll(ATRIB)) if (!PERMITIDOS.has(m[2])) achados.push(p.slice(RAIZ.length) + ':' + (i + 1) + ' ' + m[1] + '="' + m[2] + '"');
      });
    }
    expect(achados).toEqual([]);
  });

  it('lib/idioma.ts não tem mais observador de DOM', () => {
    const fonte = readFileSync(join(RAIZ, 'lib', 'idioma.ts'), 'utf8');
    expect(fonte).not.toMatch(/MutationObserver|createTreeWalker/);
  });
});
