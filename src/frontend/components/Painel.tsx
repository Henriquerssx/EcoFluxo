'use client';
// EcoFluxo · painel (identidade e interação do protótipo HydroVolt), com login e visão por perfil
// (RF01, Quadro 3 da documentação):
// - Gestor(a) de facilities: Visão geral, Ativos (com avisos para os técnicos), Central de alertas e
//   Limites de alerta;
// - Consultor(a) de sustentabilidade ESG: Indicadores de consumo, Comparar edifícios e Exportar dados;
// - Técnico(a) de manutenção: app de campo (Início, Alertas, Ficha do equipamento e Conta).
// O ESP32 (ou o MQTTX Web) publica no broker EMQX Cloud, o backend grava no Supabase e o painel lê do
// banco pela API, que confere a sessão e o perfil em toda chamada. O painel se atualiza pelos eventos
// de /api/eventos. Nesta etapa há um único edifício, o da bancada.
//
// Este componente só compõe a tela; a lógica fica nos hooks de /hooks: dados e recargas
// (useDadosPainel), eventos ao vivo (useEventosAoVivo), navegação pela URL (useNavegacaoPainel), menus
// (useMenusPainel), avisos (useAvisoRapido, useAlertaToast), animações (useAnimacaoEntrada) e efeitos
// de ponteiro (useDicaECursor).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { haQuanto } from '@/lib/formato';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { carregarSessao, primeiroNome, sair, useSessaoSemConexao, useUsuario } from '@/lib/sessao';
import { podeAcessar, type Perfil } from '@/lib/acesso';
import type { AcaoLuna } from '@/lib/luna';
import { iniciarPwa, instalarApp, situacaoComPendentes, usePwa } from '@/lib/pwa';
import { useAvisoRapido } from '@/hooks/useAvisoRapido';
import { alertaDoEvento, useAlertaToast } from '@/hooks/useAlertaToast';
import { useAnimacaoEntrada, useBoot } from '@/hooks/useAnimacaoEntrada';
import { useDadosPainel } from '@/hooks/useDadosPainel';
import { useEventosAoVivo } from '@/hooks/useEventosAoVivo';
import { ROTA, urlCampo, useNavegacaoPainel, type Tela } from '@/hooks/useNavegacaoPainel';
import { useFocoAoAbrir, useMenusPainel } from '@/hooks/useMenusPainel';
import { useDicaECursor } from '@/hooks/useDicaECursor';
import { Icone, Pulso, useIndicador } from './ui';
import { VisaoGeral, type Destino, type EstadoVisao } from './VisaoGeral';
import { TelaFechamento } from './Fechamento';
import { TelaFaturas } from './Faturas';
import { TelaAtivos } from './Ativos';
import { FormAviso } from './Avisos';
import { TelaAlertas } from './Alertas';
import { TelaExportar, TelaIndicadores } from './Indicadores';
import { TelaCampo, secaoDo, tituloCurto, type AbaCampo } from './Campo';
import { TelaLimites } from './Limites';
import { TelaComparar } from './Comparar';
import { SeletorIdioma } from './SeletorIdioma';
import { AcessoNegado } from './AcessoNegado';
import { LunaAvatar } from './luna/Avatar';
import { LunaConversa, type PedidoLuna } from './luna/Conversa';
import { IntroLuna } from './luna/Intro';
import { AvisoConexao, SemConexaoInicial, StatusRede } from './painel/Conexao';
import { useIdioma } from './IdiomaProvider';

export type { Tela } from '@/hooks/useNavegacaoPainel';

/** Nome do edifício quando o banco ainda não respondeu. */
const EDIFICIO_PADRAO = 'Bancada de testes';

/** Abas de cada perfil, na ordem do cabeçalho. O técnico navega entre as telas do app de campo. */
const ABAS: Record<Perfil, [string, string][]> = {
  gestor: [['visao', 'Visão geral'], ['ativos', 'Ativos'], ['alertas', 'Alertas'], ['limites', 'Limites']],
  consultor: [['indicadores', 'Indicadores'], ['comparar', 'Comparar edifícios'], ['faturas', 'Validar fatura'], ['exportar', 'Exportar dados']],
  tecnico: [['inicio', 'Início'], ['alertas', 'Alertas'], ['conta', 'Conta']],
};

const estilo = (i: number) => ({ '--i': i }) as CSSProperties;

// Rolagem suave só para quem não pediu movimento reduzido (WCAG 2.3.3).
const rolarAte = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });

function Abas({ perfil, atual, contagem, ir }: { perfil: Perfil; atual: string; contagem: Record<string, number | undefined>; ir: (id: string) => void }) {
  const { t } = useIdioma();
  const ref = useIndicador<HTMLElement>('tabs');
  return (
    <nav className="tabs" data-key="tabs" aria-label={t('Principal')} ref={ref}>
      {ABAS[perfil].map(([id, rotulo]) => (
        <button key={id} className={atual === id ? 'on' : undefined} aria-current={atual === id ? 'page' : undefined} onClick={() => ir(id)}>
          {t(rotulo)}{contagem[id] ? <span className="cnt"><span className="sr">{', '}</span>{contagem[id]}<span className="sr">{' ' + t(perfil === 'gestor' ? 'críticos sem confirmação' : 'pendentes')}</span></span> : null}
        </button>
      ))}
      <span className="ind" />
    </nav>
  );
}

export default function Painel({ inicial = 'visao' }: { inicial?: Tela }) {
  const { t } = useIdioma();
  const usuario = useUsuario();
  const perfil = usuario?.perfil ?? null;
  const { tela, setTela, campoNav, setCampoNav } = useNavegacaoPainel(inicial);
  const { anim, gatilho, animar } = useAnimacaoEntrada();
  const dados = useDadosPainel(perfil, tela, animar);
  const { D, indD, campoD, ativosD, alertasD, recebido, carregando, versao, carregar, carregarTela, recarregarAgora, agendarRecarga } = dados;
  const boot = useBoot(recebido);
  const { toast, aviso } = useAvisoRapido();
  const { alertaToast, mostrarAlerta, fecharAlertaToast, agendarAlertaToast, segurarAlertaToast } = useAlertaToast();
  const [lunaAberta, setLunaAberta] = useState(false);
  const { menu, setMenu, sino, setSino, lateral, setLateral, busca, setBusca, buscaRef } = useMenusPainel(lunaAberta);
  const [avisoAberto, setAvisoAberto] = useState(false);
  const [visao, setVisao] = useState<EstadoVisao>({ tabela: false, heat: '7', gauge: 'all', todosAlertas: false, todosAtivos: false, todasMedicoes: false });
  const [alertaSel, setAlertaSel] = useState<string | null>(null);
  const [pedido, setPedido] = useState<PedidoLuna | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  // Foco dos menus que abrem por cima: entra no primeiro item ao abrir e volta ao botão ao fechar.
  const menuRef = useRef<HTMLDivElement>(null), avatarRef = useRef<HTMLButtonElement>(null);
  const sinoRef = useRef<HTMLElement>(null), sinoBtnRef = useRef<HTMLButtonElement>(null);
  const lateralRef = useRef<HTMLElement>(null), burgerRef = useRef<HTMLButtonElement>(null);
  useFocoAoAbrir(menu, menuRef, avatarRef);
  useFocoAoAbrir(sino, sinoRef, sinoBtnRef);
  useFocoAoAbrir(lateral, lateralRef, burgerRef);

  // Sessão: quem está logado define as abas, os dados e o que a Luna pode consultar.
  useEffect(() => { void carregarSessao(); }, []);
  // PWA: registra o service worker uma vez e informa o usuário (telas do perfil salvas para offline).
  const pwa = usePwa();
  useEffect(() => { if (usuario) iniciarPwa({ id: usuario.id, perfil: usuario.perfil }); }, [usuario]);
  const semConexaoInicial = useSessaoSemConexao();
  // Ações do técnico salvas no aparelho: a lista, o Início e os contadores já mostram o novo estado.
  const campoVis = useMemo(() => (campoD && pwa.acoes.length
    ? { ...campoD, alertas: campoD.alertas.map((a) => ({ ...a, situacao: situacaoComPendentes(a.id, a.situacao, pwa.acoes) })) }
    : campoD), [campoD, pwa.acoes]);

  // /#luna abre a conversa assim que o perfil é conhecido.
  useEffect(() => { if (perfil && location.hash === '#luna') setLunaAberta(true); }, [perfil]);

  // Eventos ao vivo: leituras recarregam agrupadas; alerta recarrega na hora e aparece na tela (o
  // backend só manda ao gestor e ao técnico do prédio).
  useEventosAoVivo(perfil, {
    aoLeitura: agendarRecarga,
    aoAlerta: (d) => {
      recarregarAgora();
      const novo = alertaDoEvento(d);
      if (novo) mostrarAlerta(novo);
    },
  });

  // Ordem de entrada de cada card (--i), como no original.
  useLayoutEffect(() => {
    mainRef.current?.querySelectorAll<HTMLElement>('.card,.banner').forEach((c, i) => c.style.setProperty('--i', String(Math.min(i, 12))));
  });

  useDicaECursor();

  const abrirLuna = useCallback((q?: string) => { setLunaAberta(true); setLateral(false); setPedido((p) => ({ q, n: (p?.n ?? 0) + 1 })); }, [setLateral]);
  const fecharLuna = useCallback(() => setLunaAberta(false), []);

  // Até a sessão chegar, nada da plataforma aparece (sem login, o middleware já mandou para /login).
  if (!usuario || !perfil) return semConexaoInicial ? <SemConexaoInicial /> : <div id="app" className="app" aria-busy="true" />;
  // Rota de outro perfil (o middleware já barra; aqui cobre a navegação dentro da página).
  if (!podeAcessar(perfil, ROTA[tela])) return <AcessoNegado />;

  /* ações */
  // Técnico: os prédios dele (sem nenhum atribuído, não inventa a bancada).
  const edificio = perfil === 'tecnico'
    ? (campoD?.predios?.length ? campoD.predios.join(', ') : campoD ? 'Nenhum prédio atribuído' : '…')
    : D.sites[0]?.nome ?? indD?.sites[0]?.nome ?? EDIFICIO_PADRAO;
  const emBreve = (o: string) => aviso(o + ': próxima etapa da plataforma.');
  const irTela = (destino: Tela) => {
    setLateral(false); setMenu(false);
    if (destino === tela) return;
    setTela(destino);
    history.pushState(null, '', ROTA[destino]);
    window.scrollTo({ top: 0 });
    animar();
  };
  const irPara = (id: Destino) => {
    setLateral(false);
    if (tela !== 'visao') { setTela('visao'); history.pushState(null, '', ROTA.visao); }
    setVisao((v) => ({ ...v, ...(id === 'card-alertas' ? { todosAlertas: true } : id === 'card-ativos' ? { todosAtivos: true } : { todasMedicoes: true }) }));
    setTimeout(() => rolarAte(id), 0);
  };
  const recarregar = () => { setMenu(false); dados.recarregar(); };
  // App de campo do técnico: cada tela e a ficha aberta ficam na URL (o voltar do celular funciona).
  const navCampo = (aba: AbaCampo, alerta: string | null = null) => {
    setLateral(false); setMenu(false);
    // A ficha aberta a partir da lista guarda isso no histórico: "Voltar" faz history.back(), sem
    // empilhar outra entrada (o voltar do celular não entra em loop).
    history.pushState({ fichaDaLista: !!alerta }, '', urlCampo(aba, alerta));
    setCampoNav({ aba: alerta ? 'alertas' : aba, alerta });
    window.scrollTo({ top: 0 });
    if (!alerta) { void carregar(false); animar(); }
  };
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const q = (buscaRef.current?.value ?? '').trim();
    if (!q) return;
    const n = q.toUpperCase();
    const disp = D.dispositivos.find((x) => x.codigo.toUpperCase().includes(n) || (x.ativo ?? '').toUpperCase().includes(n) || (x.codigoAtivo ?? '').toUpperCase().includes(n));
    if (disp) { setBusca(false); irPara('card-ativos'); aviso(disp.codigo + ': ' + (disp.estado === 'conectado' ? 'conectado' : 'sem comunicação') + '.'); return; }
    const med = D.medicoes.find((l) => nomeMedicao(l.medicao).toUpperCase().includes(n) || l.medicao.toUpperCase().includes(n) || l.sensor.toUpperCase().includes(n));
    if (med) { setBusca(false); irPara('card-medicoes'); aviso(nomeMedicao(med.medicao) + ': ' + valorLeitura(med) + ' (' + haQuanto(med.em) + ').'); return; }
    aviso('Nada encontrado para "' + q + '".');
  };

  let i = 0;
  const criticos = D.alertas.lista.filter((a) => a.nivel === 'critico' && a.situacao === 'PENDENTE').length;
  const pendentesCampo = campoVis?.alertas.filter((a) => a.situacao === 'PENDENTE').length ?? 0;
  const andamentoCampo = campoVis?.alertas.filter((a) => a.situacao === 'CONFIRMADO').length ?? 0;
  const contagem: Record<string, number | undefined> = perfil === 'gestor' ? { alertas: criticos } : perfil === 'tecnico' ? { alertas: pendentesCampo } : {};
  const abaAtual = perfil === 'tecnico' ? campoNav.aba : tela;
  // Ações da Luna: abrir a ficha de um alerta ou ir para uma tela do próprio perfil.
  const acaoLuna = (a: AcaoLuna) => {
    if (a.tipo === 'abrir_alerta') {
      if (perfil === 'tecnico') navCampo('alertas', a.alertaId);
      else { irTela('alertas'); setAlertaSel(a.alertaId); }
    } else if (perfil !== 'tecnico' && ABAS[perfil].some(([id]) => id === a.tela)) irTela(a.tela as Tela);
  };
  // Contexto da Luna: a tela aberta e o alerta em foco (ficha do técnico ou ficha aberta na Central do gestor).
  const contextoLuna = perfil === 'tecnico'
    ? { tela: campoNav.alerta ? 'ficha' : campoNav.aba === 'alertas' ? 'campo-alertas' : campoNav.aba, alertaId: campoNav.alerta }
    : { tela: tela === 'alertas' && alertaSel ? 'ficha' : tela, alertaId: tela === 'alertas' ? alertaSel : null };
  const irAba = (id: string) => (perfil === 'tecnico' ? navCampo(id as AbaCampo) : irTela(id as Tela));
  // Técnico: o primeiro da fila sem atendimento (a lista já vem do mais crítico) fica em destaque na Luna,
  // menos quando a ficha dele já está aberta.
  const primeiroDaFila = perfil === 'tecnico' ? campoVis?.alertas.find((a) => a.situacao === 'PENDENTE') ?? null : null;
  const destaqueLuna = primeiroDaFila && primeiroDaFila.id !== campoNav.alerta
    ? { id: primeiroDaFila.id, titulo: tituloCurto(primeiroDaFila.titulo), ativo: primeiroDaFila.ativo, nivel: secaoDo(primeiroDaFila) }
    : null;

  return (
    <>
      <div id="app" className={'app' + (boot ? ' boot' : '') + (perfil === 'tecnico' ? ' app--tecnico' : '')} aria-busy={carregando}>
        <a className="pular" href="#main">{t('Pular para o conteúdo')}</a>
        <div className="shell">
          <div className="logo"><Pulso />EcoFluxo</div>
          <header className="top">
            <button ref={burgerRef} className="ib burger" aria-label={t('Abrir menu lateral')} aria-expanded={lateral} aria-controls="menu-lateral" onClick={() => setLateral((s) => !s)}><Icone n="menu" /></button>
            {perfil === 'tecnico' ? <div className="logo m-logo"><Pulso />EcoFluxo</div> : null}
            <Abas perfil={perfil} atual={abaAtual} contagem={contagem} ir={irAba} />
            <div className="acts">
              <StatusRede pwa={pwa} />
              {perfil === 'tecnico' && pwa.podeInstalar ? <button className="btn btn--line btn--sm instalar" onClick={() => void instalarApp()}><Icone n="download" cls="sm" />{t('Instalar app')}</button> : null}
              <SeletorIdioma />
              {perfil === 'gestor' ? (
                <form className={'gsearch' + (busca ? ' open' : '')} id="gs" role="search" onSubmit={buscar}>
                  <button type="button" aria-label={t('Buscar dispositivo ou medição')} aria-expanded={busca} aria-controls="gs-q" onClick={() => setBusca((s) => !s)}><Icone n="search" /></button>
                  <label className="sr" htmlFor="gs-q">{t('Buscar dispositivo ou medição')}</label>
                  <input id="gs-q" ref={buscaRef} type="search" placeholder={t('Buscar, ex.: temperatura')} autoComplete="off" tabIndex={busca ? 0 : -1} />
                </form>
              ) : null}
              {perfil === 'gestor' ? (
                <button ref={sinoBtnRef} className="ib ib-sino" aria-label={t('Alertas críticos sem confirmação: ' + criticos)} aria-expanded={sino} aria-controls="sino-lista" onClick={() => { setMenu(false); setSino((s) => !s); }}>
                  <Icone n="bell" />{criticos ? <span className="badge">{criticos}</span> : null}
                </button>
              ) : perfil === 'tecnico' ? (
                <button className="ib" aria-label={t('Alertas pendentes na sua fila: ' + pendentesCampo)} onClick={() => navCampo('alertas')}>
                  <Icone n="bell" />{pendentesCampo ? <span className="badge">{pendentesCampo}</span> : null}
                </button>
              ) : null}
              <button ref={avatarRef} className="avatar" aria-label={t('Menu da conta') + ': ' + usuario.nome + ', ' + t(usuario.nomePerfil)} aria-expanded={menu} aria-controls="menu-conta" onClick={() => { setSino(false); setMenu((m) => !m); }}>{usuario.iniciais}</button>
            </div>
          </header>
          <aside ref={lateralRef} id="menu-lateral" className={'side' + (lateral ? ' open' : '')} aria-label={t('Menu lateral')}>
            <h1 style={estilo(i++)}>{t('Olá,')}<br />{primeiroNome(usuario)}!</h1>
            <p className="lead" style={estilo(i++)}>{usuario.nome} · {t(usuario.nomePerfil)}</p>
            <div className="lbl" style={estilo(i++)}>
              {t('Edifícios')}{perfil === 'gestor' ? <button className="plus" aria-label={t('Cadastrar edifício')} onClick={() => emBreve('Cadastro de edifícios')}><Icone n="plus" cls="xs" /></button> : null}
            </div>
            <button className="sitem on" style={estilo(i++)} aria-pressed onClick={() => setLateral(false)}>
              <Icone n="building" />{edificio === EDIFICIO_PADRAO || edificio === 'Nenhum prédio atribuído' ? t(edificio) : edificio}<Icone n="chevD" cls="sm chev" />
            </button>
            <div className="lbl" style={estilo(i++)}>{t('Atalhos')}</div>
            {perfil === 'gestor' ? (
              <>
                <button className={'sitem' + (tela === 'limites' ? ' on' : '')} style={estilo(i++)} onClick={() => irTela('limites')}><Icone n="sliders" />{t('Limites de alerta')}</button>
                <div className="lbl" style={estilo(i++)}>{t('Relatórios')}</div>
                <button className={'sitem' + (tela === 'fechamento' ? ' on' : '')} style={estilo(i++)} onClick={() => irTela('fechamento')}><Icone n="doc" />{t('Fechamento de ontem')}</button>
              </>
            ) : perfil === 'consultor' ? (
              <>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('indicadores')}><Icone n="leaf" />{t('Indicadores de consumo')}</button>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('comparar')}><Icone n="compare" />{t('Comparar edifícios')}</button>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('faturas')}><Icone n="doc" />{t('Validar fatura')}</button>
                <button className="sitem" style={estilo(i++)} onClick={() => irTela('exportar')}><Icone n="download" />{t('Exportar dados')}</button>
              </>
            ) : (
              <>
                <button className="sitem" style={estilo(i++)} onClick={() => navCampo('alertas')}><Icone n="clock" />{t('Aguardando atendimento')}<span className="meta">{pendentesCampo}</span></button>
                <button className="sitem" style={estilo(i++)} onClick={() => navCampo('alertas')}><Icone n="wrench" />{t('Em atendimento')}<span className="meta">{andamentoCampo}</span></button>
              </>
            )}
          </aside>
          <main className={'panel' + (anim ? ' anim' : '')} id="main" tabIndex={-1} ref={mainRef}>
            <AvisoConexao pwa={pwa} atualizadoEm={(perfil === 'gestor' ? (recebido ? D.atualizadoEm : null) : perfil === 'consultor' ? indD?.atualizadoEm : campoD?.atualizadoEm) ?? null} />
            {tela === 'ativos' ? <TelaAtivos d={ativosD} aviso={aviso} aoMudar={() => void carregarTela('ativos')} versao={versao} />
              : tela === 'alertas' ? <TelaAlertas d={alertasD} abrirId={alertaSel} aoAbrir={setAlertaSel} versao={versao} />
              : tela === 'limites' ? <TelaLimites aviso={aviso} />
              : tela === 'fechamento' ? <TelaFechamento />
              : tela === 'indicadores' ? <TelaIndicadores d={indD} edificio={edificio} gatilho={gatilho} irExportar={() => irTela('exportar')} />
              : tela === 'comparar' ? <TelaComparar versao={versao} />
              : tela === 'faturas' ? <TelaFaturas versao={versao} />
              : tela === 'exportar' ? <TelaExportar d={indD} edificio={edificio} voltar={() => irTela('indicadores')} aviso={aviso} versao={versao} />
              : tela === 'campo' ? (
                <TelaCampo
                  d={campoVis} usuario={usuario} aba={campoNav.aba} alerta={campoNav.alerta} versao={versao}
                  voltar={() => (history.state?.fichaDaLista ? history.back() : navCampo('alertas'))}
                  ir={navCampo} abrir={(id) => navCampo('alertas', id)} recarregar={() => void carregar(false)} aviso={aviso}
                />
              )
              : (
                <VisaoGeral
                  d={D} edificio={edificio} e={visao} gatilho={gatilho} versao={versao} aviso={aviso}
                  acoes={{ irPara, irCentral: (id) => { if (id) setAlertaSel(id); irTela('alertas'); }, avisar: () => { dados.garantirAtivos(); setAvisoAberto(true); }, mudar: (p) => setVisao((v) => ({ ...v, ...p })) }}
                />
              )}
          </main>
          {avisoAberto && perfil === 'gestor' ? (
            ativosD?.ativos.length
              ? <FormAviso ativos={ativosD.ativos} aoFechar={() => setAvisoAberto(false)} aoEnviar={(m) => { aviso(m); void carregar(false); }} />
              : null
          ) : null}
          {sino && perfil === 'gestor' ? (
            <section ref={sinoRef} id="sino-lista" className="menu sino-menu" aria-labelledby="sino-t">
              <div className="h"><b id="sino-t">{t('Alertas abertos')}</b><small>{t(D.alertas.abertos ? D.alertas.criticos + ' crítico(s) · ' + (D.alertas.atencao ?? D.alertas.abertos - D.alertas.criticos) + ' em atenção' : 'Nenhum alerta aberto')}</small></div>
              {D.alertas.lista.slice(0, 6).map((a) => (
                <button key={a.id} onClick={() => { setSino(false); setAlertaSel(a.id); irTela('alertas'); }}>
                  <span className={'av lv-' + a.nivel}><Icone n={a.nivel === 'critico' ? 'oct' : 'tri'} cls="sm" /></span>
                  <span className="sino-t"><b>{t(a.titulo)}</b><small>{a.ativo + ' · ' + t(a.situacao === 'PENDENTE' ? 'aberto' : 'em atendimento')}</small></span>
                </button>
              ))}
              <div className="sep" />
              <button onClick={() => { setSino(false); irTela('alertas'); }}><Icone n="arrowR" cls="sm" />{t('Abrir a Central de alertas')}</button>
            </section>
          ) : null}
          {menu ? (
            <div ref={menuRef} id="menu-conta" className="menu">
              <div className="h">
                <span className="avatar" aria-hidden="true">{usuario.iniciais}</span>
                <div><b>{usuario.nome}</b><small>{t(usuario.nomePerfil)}</small><br /><small>{usuario.email}</small></div>
              </div>
              <div className="sep" />
              <button onClick={recarregar}><Icone n="refresh" cls="sm" />{t('Atualizar agora')}</button>
              <button onClick={() => { setMenu(false); location.assign('/seguranca'); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>{t('Segurança (2FA)')}</button>
              {/* Manual interativo de montagem (document/outros/manual-interativo), servido de public/. Abre em outra aba para não perder o painel. */}
              <button onClick={() => { setMenu(false); window.open('/manual-interativo.html', '_blank', 'noopener'); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" /><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" /></svg>{t('Manual de instruções')}</button>
              <button onClick={() => { setMenu(false); void sair(); }}><Icone n="logout" cls="sm" />{t('Sair')}</button>
            </div>
          ) : null}
        </div>
        {!lunaAberta ? (
          <button className="luna-fab" aria-label={t('Abrir a Luna, agente de IA')} onClick={() => abrirLuna()}>
            <LunaAvatar tam="fab" /><span className="luna-tip">{t('Pergunte à Luna')}</span>
          </button>
        ) : null}
        {/* Fundo escurecido: clique fora fecha; no teclado, Esc e o botão do menu fazem o mesmo. */}
        {lateral ? <div className="scrim side-scrim" style={{ zIndex: 65 }} aria-hidden="true" onClick={() => setLateral(false)} /> : null}
        {perfil === 'tecnico' ? (
          <nav className="mnav" aria-label={t('Navegação do app de campo')}>
            {([['inicio', 'Início', 'home'], ['alertas', 'Alertas', 'bell'], ['luna', 'Luna', ''], ['conta', 'Conta', 'user']] as const).map(([id, rotulo, ic]) => id === 'luna' ? (
              <button key={id} onClick={() => abrirLuna()} aria-label={t('Abrir a Luna, agente de IA')}><LunaAvatar tam="xs" />{t(rotulo)}</button>
            ) : (
              <button key={id} className={campoNav.aba === id ? 'on' : undefined} aria-current={campoNav.aba === id ? 'page' : undefined} onClick={() => navCampo(id)}>
                <Icone n={ic} />{t(rotulo)}{id === 'alertas' && pendentesCampo ? <span className="cnt"><span className="sr">{', '}</span>{pendentesCampo}<span className="sr">{' ' + t('pendentes')}</span></span> : null}
              </button>
            ))}
          </nav>
        ) : null}
      </div>
      <LunaConversa aberto={lunaAberta} pedido={pedido} dados={perfil === 'gestor' && recebido ? D : null} edificio={edificio} contexto={contextoLuna} aoFechar={fecharLuna} aoAcao={acaoLuna} aviso={aviso} destaque={destaqueLuna} />
      {alertaToast ? (
        // Mouse em cima ou foco dentro pausam o fim automático (WCAG 2.2.1); não é um controle.
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div className={'atoast atoast--' + alertaToast.nivel} role={alertaToast.nivel === 'critico' ? 'alert' : 'status'} key={'a' + alertaToast.n}
          onMouseEnter={segurarAlertaToast} onMouseLeave={() => agendarAlertaToast(alertaToast.nivel, 4000)}
          onFocus={segurarAlertaToast} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) agendarAlertaToast(alertaToast.nivel, 4000); }}>
          <span className="atoast-ic" aria-hidden="true"><Icone n={alertaToast.nivel === 'critico' ? 'oct' : alertaToast.nivel === 'atencao' ? 'tri' : 'info'} cls="sm" /></span>
          <div className="atoast-tx">
            <b>{t(alertaToast.rotulo)}</b>
            <span>{t(alertaToast.titulo)}</span>
            {alertaToast.ativo ? <small>{alertaToast.ativo}</small> : null}
          </div>
          {alertaToast.id && perfil !== 'consultor' ? (
            <button className="atoast-ver" onClick={() => { const id = alertaToast.id as string; fecharAlertaToast(); acaoLuna({ tipo: 'abrir_alerta', alertaId: id, rotulo: '' }); }}>{t('Ver')}</button>
          ) : null}
          <button className="atoast-x" aria-label={t('Fechar o aviso')} onClick={fecharAlertaToast}><Icone n="x" cls="xs" /></button>
        </div>
      ) : null}
      {/* Região de anúncio fixa: existe desde o início e só troca o texto, para todo leitor de tela
          anunciar (região recém-inserida nem sempre é lida). O aviso visível fica fora da leitura. */}
      <div className="sr" role="status">{toast ? <span key={toast.n}>{t(toast.msg)}</span> : null}</div>
      {toast ? (
        <div className="toast" aria-hidden="true" key={toast.n}>
          <span className="c"><Icone n="check" cls="xs" /></span><span>{t(toast.msg)}</span>
        </div>
      ) : null}
      <IntroLuna />
    </>
  );
}
