// Acessibilidade (axe, WCAG 2.2 A/AA) de cada tela principal, renderizada dentro do painel completo
// (cabeçalho, menu lateral, navegação) com o perfil dono da tela, em pt e en. A API é simulada com os
// dados mínimos de ./fixtures.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IdiomaProvider } from '@/components/IdiomaProvider';
import Painel from '@/components/Painel';
import { FormAviso } from '@/components/Avisos';
import { LunaConversa } from '@/components/luna/Conversa';
import type { Tela } from '@/hooks/useNavegacaoPainel';
import { ATIVOS, rotas, USUARIOS } from './fixtures';
import { auditar } from './axe';

vi.mock('next/navigation', () => ({ usePathname: () => location.pathname, useRouter: () => ({ push() {}, replace() {}, prefetch() {} }) }));

type Perfil = keyof typeof USUARIOS;
type Idioma = 'pt' | 'en';

const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

function simularApi(perfil: Perfil) {
  const tabela = rotas(perfil);
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const caminho = new URL(url, 'http://localhost').pathname;
    const achou = tabela.find(([re]) => re.test(caminho));
    return achou ? resposta(achou[1]) : resposta({ erro: 'não encontrado' }, 404);
  }));
}

/** Deixa as promessas e os efeitos assentarem (carga da sessão, dados e telas que buscam sozinhas). */
const assentar = () => act(async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)); });

async function montar(no: React.ReactNode, idioma: Idioma) {
  if (idioma === 'en') localStorage.setItem('ecofluxo.idioma', 'en');
  await act(async () => { render(<IdiomaProvider>{no}</IdiomaProvider>); });
  await assentar();
}

beforeEach(() => { document.title = 'EcoFluxo'; document.documentElement.lang = 'pt-BR'; });
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); history.replaceState(null, '', '/'); });

const TELAS: [Perfil, Tela, string][] = [
  ['gestor', 'visao', '/'],
  ['gestor', 'ativos', '/ativos'],
  ['gestor', 'alertas', '/alertas'],
  ['gestor', 'limites', '/limites'],
  ['gestor', 'fechamento', '/fechamento'],
  ['consultor', 'indicadores', '/indicadores'],
  ['consultor', 'comparar', '/comparar'],
  ['consultor', 'faturas', '/faturas'],
  ['consultor', 'exportar', '/exportar'],
  ['tecnico', 'campo', '/campo'],
];

describe.each<Idioma>(['pt', 'en'])('telas principais (%s)', (idioma) => {
  it.each(TELAS)('%s · %s', async (perfil, tela, rota) => {
    history.replaceState(null, '', rota);
    simularApi(perfil);
    await montar(<Painel inicial={tela} />, idioma);
    expect(document.querySelector('main')).not.toBeNull();
    expect(await auditar()).toEqual([]);
  });

  it('técnico · lista de alertas e ficha do equipamento', async () => {
    simularApi('tecnico');
    history.replaceState(null, '', '/campo?tela=alertas');
    await montar(<Painel inicial="campo" />, idioma);
    expect(await auditar()).toEqual([]);
    cleanup();
    history.replaceState(null, '', '/campo?alerta=a1');
    await montar(<Painel inicial="campo" />, idioma);
    expect(await auditar()).toEqual([]);
    cleanup();
    history.replaceState(null, '', '/campo?tela=conta');
    await montar(<Painel inicial="campo" />, idioma);
    expect(await auditar()).toEqual([]);
  });

  it('gestor · ficha aberta na Central de alertas', async () => {
    simularApi('gestor');
    history.replaceState(null, '', '/alertas');
    await montar(<Painel inicial="alertas" />, idioma);
    const linha = document.querySelector<HTMLElement>('[data-id="a1"], .arow, tbody tr');
    if (linha) { fireEvent.click(linha); await assentar(); }
    expect(await auditar()).toEqual([]);
  });

  it('gestor · menus do cabeçalho abertos (perfil, sino e menu lateral)', async () => {
    simularApi('gestor');
    await montar(<Painel inicial="visao" />, idioma);
    const nomes = idioma === 'en' ? { sino: /critical alerts/i, perfil: /account menu/i } : { sino: /alertas críticos/i, perfil: /menu da conta/i };
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: nomes.sino })); });
    expect(await auditar()).toEqual([]);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: nomes.perfil })); });
    expect(await auditar()).toEqual([]);
  });

  it('gestor · formulário de aviso aos técnicos', async () => {
    simularApi('gestor');
    await montar(<FormAviso ativos={ATIVOS.ativos} aoFechar={() => {}} aoEnviar={() => {}} />, idioma);
    expect(await auditar()).toEqual([]);
  });

  it('Luna · conversa aberta', async () => {
    simularApi('gestor');
    await montar(
      <LunaConversa aberto pedido={null} dados={null} edificio="Bancada de testes" contexto={{ tela: 'visao', alertaId: null }}
        aoFechar={() => {}} aoAcao={() => {}} aviso={() => {}} destaque={null} />,
      idioma,
    );
    expect(await auditar()).toEqual([]);
  });
});
