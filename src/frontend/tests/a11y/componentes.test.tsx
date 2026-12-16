// Acessibilidade (axe, WCAG 2.2 A/AA) dos componentes compartilhados e das telas de acesso, em pt e en.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { IdiomaProvider } from '@/components/IdiomaProvider';
import {
  Cabecalho, Chip, ChipNivel, COM, ContadorEscalonamento, Estado, EstadoIcone, LEITURA, Paginador, Rb, Segmentado, SeloNatureza, Vazio,
} from '@/components/ui';
import { GraficoConsumo, Medidor, TabelaSerie } from '@/components/Graficos';
import { SeletorIdioma } from '@/components/SeletorIdioma';
import { Aviso, CampoSenha, ErroCampo, LayoutAcesso } from '@/components/acesso/Layout';
import { INDICADORES, USUARIOS } from './fixtures';
import { auditar } from './axe';

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push() {}, replace() {}, prefetch() {} }) }));

type Idioma = 'pt' | 'en';
const IDIOMAS: Idioma[] = ['pt', 'en'];

async function montar(no: ReactNode, idioma: Idioma) {
  if (idioma === 'en') localStorage.setItem('ecofluxo.idioma', 'en');
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(<IdiomaProvider>{no}</IdiomaProvider>); });
  return r;
}

const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  document.title = 'EcoFluxo';
  document.documentElement.lang = 'pt-BR';
});
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

describe('auditor', () => {
  it('acusa o que deve acusar (botão sem nome, campo sem rótulo, imagem sem alt)', async () => {
    // Erros de propósito: o auditor precisa acusar os três.
    // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element
    render(<main><button type="button"><svg aria-hidden="true" /></button><input /><img src="x.png" /></main>);
    const v = (await auditar()).join('\n');
    expect(v).toMatch(/button-name/);
    expect(v).toMatch(/label/);
    expect(v).toMatch(/image-alt/);
  });
});

describe.each(IDIOMAS)('componentes compartilhados (%s)', (idioma) => {
  it('ui.tsx: botões, chips, segmentado, paginação, cabeçalho e estados', async () => {
    await montar(
      <main>
        <Cabecalho titulo="Central de alertas" crumb="Alertas" eyebrow="Ao vivo" acoes={<Rb icone="refresh" label="Atualizar agora" />} />
        <Segmentado chave="t" valor="todos" opcoes={[['todos', 'Todos'], ['critico', 'Crítico']]} label="Filtrar alertas" aoMudar={() => {}} />
        <ChipNivel nivel="critico" /><Chip a={COM.conectado} /><Estado a={LEITURA.STATUS_SENSOR_FAULT} /><EstadoIcone nivel="atencao" />
        <SeloNatureza a={{ categoria: 'sensor' }} /><SeloNatureza a={{ categoria: 'temperatura', medicao: 'temperatura' }} />
        <ContadorEscalonamento a={{ situacao: 'PENDENTE', escalonado: false, escalonaEm: new Date(Date.now() + 600000).toISOString() }} />
        <ContadorEscalonamento a={{ situacao: 'PENDENTE', escalonado: true }} />
        <Paginador pagina={1} paginas={3} exibidos={8} total={20} mudar={() => {}} />
        <Vazio>Nenhum alerta aberto.</Vazio>
        <SeletorIdioma />
      </main>,
      idioma,
    );
    expect(await auditar()).toEqual([]);
  });

  it('Graficos.tsx: gráfico de consumo, tabela e medidor', async () => {
    await montar(
      <main>
        <GraficoConsumo c={INDICADORES.energia!} tipo="energia" tabela={false} />
        <GraficoConsumo c={INDICADORES.agua!} tipo="agua" tabela />
        <TabelaSerie labels={['00h', '01h']} series={[[1, 2]]} colA="Hora" cols={['Energia (kWh)']} valFmt={(v) => String(v)} />
        <Medidor pct={75} big="75%" sub="Reconhecimento" />
      </main>,
      idioma,
    );
    expect(await auditar()).toEqual([]);
  });

  it('acesso/Layout.tsx: moldura, campo de senha com erro e avisos', async () => {
    await montar(
      <LayoutAcesso>
        <form>
          <h1>Entrar</h1>
          <div className="fld">
            <label htmlFor="email"><span>E-mail institucional</span></label>
            <input id="email" className="inp" aria-invalid aria-describedby="email-erro" />
            <ErroCampo id="email-erro" msg="Informe um e-mail válido." />
          </div>
          <CampoSenha rotulo="Senha" id="senha" erro="Informe a senha." />
          <Aviso tipo="erro">E-mail ou senha incorretos.</Aviso>
          <Aviso tipo="info">Sua sessão terminou.</Aviso>
        </form>
      </LayoutAcesso>,
      idioma,
    );
    expect(await auditar()).toEqual([]);
  });
});

describe.each(IDIOMAS)('telas de acesso (%s)', (idioma) => {
  it('Login', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta({}, 401)));
    const { default: Login } = await import('@/components/Login');
    await montar(<Login />, idioma);
    expect(await auditar()).toEqual([]);
  });

  it('Login: etapa do código 2FA', async () => {
    history.replaceState(null, '', '/login?etapa=2fa');
    const { default: Login } = await import('@/components/Login');
    await montar(<Login />, idioma);
    expect(await auditar()).toEqual([]);
    history.replaceState(null, '', '/');
  });

  it('Login: confirmar vínculo com o Google', async () => {
    history.replaceState(null, '', '/login?etapa=vincular-google');
    const { default: Login } = await import('@/components/Login');
    await montar(<Login />, idioma);
    expect(await auditar()).toEqual([]);
    history.replaceState(null, '', '/');
  });

  it('Recuperar senha', async () => {
    const { default: RecuperarSenha } = await import('@/components/RecuperarSenha');
    await montar(<RecuperarSenha />, idioma);
    expect(await auditar()).toEqual([]);
  });

  it('Redefinir senha (link válido e link inválido)', async () => {
    const { default: RedefinirSenha } = await import('@/components/RedefinirSenha');
    history.replaceState(null, '', '/redefinir-senha#access_token=abc&type=recovery');
    await montar(<RedefinirSenha />, idioma);
    expect(await auditar()).toEqual([]);
    cleanup();
    history.replaceState(null, '', '/redefinir-senha');
    await montar(<RedefinirSenha />, idioma);
    expect(await auditar()).toEqual([]);
  });

  it('Segurança (2FA desativado e ativo)', async () => {
    const { default: Seguranca } = await import('@/components/Seguranca');
    const fetchCom = (status2fa: unknown) => vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      /sessao/.test(url) ? resposta({ usuario: USUARIOS.gestor }) : resposta(status2fa)));
    fetchCom({ ativo: false, codigosRestantes: 0, atualizadoEm: null });
    await montar(<Seguranca />, idioma);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(await auditar()).toEqual([]);
    cleanup();
    fetchCom({ ativo: true, codigosRestantes: 6, atualizadoEm: new Date().toISOString() });
    await montar(<Seguranca />, idioma);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(await auditar()).toEqual([]);
  });

  it('Acesso negado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta({ usuario: USUARIOS.tecnico })));
    const { AcessoNegado } = await import('@/components/AcessoNegado');
    await montar(<AcessoNegado />, idioma);
    expect(await auditar()).toEqual([]);
  });
});
