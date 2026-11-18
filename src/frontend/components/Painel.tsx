'use client';
// EcoFluxo · painel (identidade e interação do protótipo HydroVolt): Visão geral, Ativos e Central de alertas.
// Os dados vêm de /api/visao-geral: o ESP32 (ou o MQTTX Web) publica no broker EMQX Cloud, o backend
// grava no Supabase e o painel lê do banco. Ele se atualiza sozinho pelos eventos de /api/eventos.
// Nesta etapa há um único edifício, o da bancada, e nenhum limiar gera alertas: os blocos de alertas,
// mapa de ocorrências e reconhecimento leem a tabela alerts, que fica vazia até a próxima sprint.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { Alertas, Ativos, Saude, VisaoGeral as Dados } from '@/lib/tipos';
import { URL_VISAO_GERAL, VAZIO, buscarAlertas, buscarAtivos, buscarSaude, buscarVisaoGeral } from '@/lib/api';
import { haQuanto, pad2 } from '@/lib/formato';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { USUARIO } from '@/lib/usuario';
import { preferencias, usePreferencias } from '@/lib/preferencias';
import { Icone, LEITURA, Pulso, useIndicador } from './ui';
import { VisaoGeral, type Destino, type EstadoVisao } from './VisaoGeral';
import { TelaAtivos } from './Ativos';
import { TelaAlertas } from './Alertas';
import { LunaAvatar } from './luna/Avatar';
import { LunaConversa, type PedidoLuna } from './luna/Conversa';
import { IntroLuna } from './luna/Intro';

/** Nome do edifício quando o banco ainda não respondeu. */
const EDIFICIO_PADRAO = 'Bancada de testes';

export type Tela = 'visao' | 'ativos' | 'alertas';
const ROTA: Record<Tela, string> = { visao: '/', ativos: '/ativos', alertas: '/alertas' };
const telaDaRota = (caminho: string): Tela => (caminho.startsWith('/ativos') ? 'ativos' : caminho.startsWith('/alertas') ? 'alertas' : 'visao');

const estilo = (i: number) => ({ '--i': i }) as CSSProperties;

function baixarCsv(csv: string, nome: string) {
  try {
    const u = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const l = document.createElement('a');
    l.href = u; l.download = nome; document.body.appendChild(l); l.click(); l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  } catch { /* navegador sem download */ }
}

const rolarAte = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

function Abas({ tela, criticos, ir }: { tela: Tela; criticos: number; ir: (t: Tela) => void }) {
  const ref = useIndicador<HTMLElement>('tabs');
  const aba = (t: Tela) => ({ className: tela === t ? 'on' : undefined, 'aria-current': tela === t ? ('page' as const) : undefined, onClick: () => ir(t) });
  return (
    <nav className="tabs" data-key="tabs" aria-label="Principal" ref={ref}>
      <button {...aba('visao')}>Visão geral</button>
      <button {...aba('ativos')}>Ativos</button>
      <button {...aba('alertas')}>Alertas{criticos ? <span className="cnt">{criticos}</span> : null}</button>
      <span className="ind" />
    </nav>
  );
}

function LinhaFluxo({ ok, t, det }: { ok: boolean; t: string; det: string }) {
  return (
    <button role="menuitem" style={{ height: 'auto', padding: '8px 12px', alignItems: 'flex-start' }}>
      <Icone n={ok ? 'check' : 'info'} cls="sm" />
      <span><b style={{ fontWeight: 500, display: 'block' }}>{t}</b><small style={{ color: 'var(--muted)' }}>{det}</small></span>
    </button>
  );
}

export default function Painel({ inicial = 'visao' }: { inicial?: Tela }) {
  const [tela, setTela] = useState<Tela>(inicial);
  const [ativosD, setAtivosD] = useState<Ativos | null>(null);
  const [alertasD, setAlertasD] = useState<Alertas | null>(null);
  const [D, setD] = useState<Dados>(VAZIO);
  const [recebido, setRecebido] = useState(false);
  const [saude, setSaude] = useState<Saude | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [visao, setVisao] = useState<EstadoVisao>({ tabela: false, heat: '7', gauge: 'all', todosAlertas: false, todosAtivos: false, todasMedicoes: false });
  const [menu, setMenu] = useState(false);
  const [lateral, setLateral] = useState(false);
  const [busca, setBusca] = useState(false);
  const [boot, setBoot] = useState(true);
  const [anim, setAnim] = useState(true);
  const [gatilho, setGatilho] = useState(0);
  const [toast, setToast] = useState<{ msg: string; n: number } | null>(null);
  const [lunaAberta, setLunaAberta] = useState(false);
  const [pedido, setPedido] = useState<PedidoLuna | null>(null);

  const ref = useRef({ carregando: false, primeira: true, ultima: 0, tela: inicial });
  ref.current.tela = tela;
  const mainRef = useRef<HTMLElement>(null);
  const buscaRef = useRef<HTMLInputElement>(null);
  const timers = useRef<{ anim?: ReturnType<typeof setTimeout>; toast?: ReturnType<typeof setTimeout>; recarga?: ReturnType<typeof setTimeout> }>({});

  const aviso = useCallback((msg: string) => {
    clearTimeout(timers.current.toast);
    setToast((t) => ({ msg, n: (t?.n ?? 0) + 1 }));
    timers.current.toast = setTimeout(() => setToast(null), 3800);
  }, []);

  // Entrada dos cards: tira a classe .anim e devolve no quadro seguinte, para as animações recomeçarem.
  const animar = useCallback(() => {
    setGatilho((g) => g + 1);
    setAnim(false);
    requestAnimationFrame(() => setAnim(true));
    clearTimeout(timers.current.anim);
    timers.current.anim = setTimeout(() => setAnim(false), 1800);
  }, []);
  useEffect(() => { timers.current.anim = setTimeout(() => setAnim(false), 1800); }, []);

  const carregar = useCallback(async (comAnimacao: boolean) => {
    if (ref.current.carregando) return;
    ref.current.carregando = true; setCarregando(true);
    const j = await buscarVisaoGeral();
    const primeira = ref.current.primeira;
    ref.current.primeira = false;
    setD(j ?? VAZIO);
    setRecebido(true);
    if (primeira || comAnimacao) animar();
    ref.current.carregando = false; setCarregando(false);
  }, [animar]);

  const carregarSaude = useCallback(async () => setSaude(await buscarSaude()), []);

  // Dados da tela de Ativos ou da Central de alertas (a Visão geral carrega sempre, para a moldura e a Luna).
  const carregarTela = useCallback(async (t: Tela) => {
    if (t === 'ativos') setAtivosD(await buscarAtivos());
    else if (t === 'alertas') setAlertasD(await buscarAlertas());
  }, []);
  useEffect(() => { void carregarTela(tela); }, [tela, carregarTela]);

  // Voltar e avançar do navegador trocam a tela.
  useEffect(() => {
    const f = () => setTela(telaDaRota(location.pathname));
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);

  // Primeira carga, eventos ao vivo (SSE) e recargas de reserva.
  useEffect(() => {
    if (location.hash === '#luna') setLunaAberta(true);
    void carregar(true); void carregarSaude();
    const agendar = () => {
      clearTimeout(timers.current.recarga);
      timers.current.recarga = setTimeout(() => { ref.current.ultima = Date.now(); void carregar(false); void carregarTela(ref.current.tela); }, Math.max(1500, 5000 - (Date.now() - ref.current.ultima)));
    };
    let es: EventSource | null = null;
    if (window.EventSource) {
      es = new EventSource('/api/eventos');
      ['telemetria', 'status'].forEach((t) => es?.addEventListener(t, agendar));
    }
    const s = setInterval(carregarSaude, 15000);
    const c = setInterval(() => { void carregar(false); void carregarTela(ref.current.tela); }, 60000); // reserva, caso o fluxo de eventos caia
    return () => { es?.close(); clearInterval(s); clearInterval(c); clearTimeout(timers.current.recarga); };
  }, [carregar, carregarSaude, carregarTela]);

  // Tira a classe .boot 1,6 s depois da primeira resposta.
  useEffect(() => {
    if (!recebido || !boot) return;
    const t = setTimeout(() => setBoot(false), 1600);
    return () => clearTimeout(t);
  }, [recebido, boot]);

  // Ordem de entrada de cada card (--i), como no original.
  useLayoutEffect(() => {
    mainRef.current?.querySelectorAll<HTMLElement>('.card,.banner').forEach((c, i) => c.style.setProperty('--i', String(Math.min(i, 12))));
  });

  // Fecha o menu do perfil ao clicar fora dele.
  useEffect(() => {
    if (!menu) return;
    const f = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest('.menu') || t.closest('header .avatar')) return;
      setMenu(false);
    };
    document.addEventListener('click', f);
    return () => document.removeEventListener('click', f);
  }, [menu]);

  // Esc fecha, na ordem: menu, menu lateral e busca (a Luna cuida do próprio Esc).
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || lunaAberta) return;
      if (menu) setMenu(false); else if (lateral) setLateral(false); else if (busca) setBusca(false);
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [menu, lateral, busca, lunaAberta]);

  // Dica do mapa de ocorrências e olhar da Luna seguindo o cursor.
  useEffect(() => {
    let tip: HTMLDivElement | null = null;
    const over = (e: MouseEvent) => {
      const t = (e.target as Element).closest<HTMLElement>('[data-tip]');
      if (tip) { tip.remove(); tip = null; }
      if (!t || !t.dataset.tip) return;
      const r = t.getBoundingClientRect();
      tip = document.createElement('div'); tip.className = 'ctip'; tip.textContent = t.dataset.tip;
      tip.style.left = r.left + r.width / 2 + 'px'; tip.style.top = r.top + 'px';
      document.body.appendChild(tip);
    };
    let olhar = 0;
    const move = (e: PointerEvent) => {
      if (olhar || !preferencias().seguirCursor) return;
      olhar = requestAnimationFrame(() => {
        olhar = 0;
        document.querySelectorAll<HTMLElement>('.luna').forEach((l) => {
          const r = l.getBoundingClientRect(), s = r.width || 1;
          const dx = e.clientX - (r.left + s / 2), dy = e.clientY - (r.top + s / 2), dist = Math.hypot(dx, dy) || 1, m = Math.min(1, dist / 400) * s * 0.06;
          l.style.setProperty('--lx', ((dx / dist) * m).toFixed(2) + 'px');
          l.style.setProperty('--ly', ((dy / dist) * m).toFixed(2) + 'px');
        });
      });
    };
    document.addEventListener('mouseover', over);
    document.addEventListener('pointermove', move);
    return () => { document.removeEventListener('mouseover', over); document.removeEventListener('pointermove', move); tip?.remove(); };
  }, []);

  // Com "Seguir o cursor" desligado nos ajustes da Luna, os olhos voltam para o centro.
  const { seguirCursor } = usePreferencias();
  useEffect(() => {
    if (seguirCursor) return;
    document.querySelectorAll<HTMLElement>('.luna').forEach((l) => { l.style.removeProperty('--lx'); l.style.removeProperty('--ly'); });
  }, [seguirCursor]);

  /* ações */
  const edificio = D.sites[0]?.nome ?? EDIFICIO_PADRAO;
  const emBreve = (o: string) => aviso(o + ': próxima etapa da plataforma.');
  const irTela = (t: Tela) => {
    setLateral(false); setMenu(false);
    if (t === tela) return;
    setTela(t);
    history.pushState(null, '', ROTA[t]);
    window.scrollTo({ top: 0 });
    animar();
  };
  const irPara = (id: Destino) => {
    setLateral(false);
    if (tela !== 'visao') { setTela('visao'); history.pushState(null, '', ROTA.visao); }
    setVisao((v) => ({ ...v, ...(id === 'card-alertas' ? { todosAlertas: true } : id === 'card-ativos' ? { todosAtivos: true } : { todasMedicoes: true }) }));
    setTimeout(() => rolarAte(id), 0);
  };
  const recarregar = () => { setMenu(false); void carregar(true); void carregarSaude(); };
  const exportar = () => {
    if (!D.medicoes.length) { aviso('Ainda não há leituras no banco para exportar.'); return; }
    const linhas = [['Medição', 'Código', 'Sensor', 'Dispositivo', 'Valor', 'Unidade', 'Status', 'Recebida em']].concat(
      D.medicoes.map((l) => [nomeMedicao(l.medicao), l.medicao, l.sensor, l.dispositivo, String(l.valor).replace('.', ','), l.unidade, LEITURA[l.status].t, new Date(l.em).toLocaleString('pt-BR')]),
    );
    const hoje = new Date();
    baixarCsv(linhas.map((r) => r.map((c) => String(c).replace(/;/g, ',')).join(';')).join('\n'), 'ecofluxo_leituras_' + hoje.getFullYear() + '-' + pad2(hoje.getMonth() + 1) + '-' + pad2(hoje.getDate()) + '.csv');
    aviso('Leituras exportadas: ' + (linhas.length - 1) + ' medições.');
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
    aviso('Nada encontrado para "' + q + '" nas leituras do banco.');
  };
  const abrirLuna = (q?: string) => { setLunaAberta(true); setLateral(false); setPedido((p) => ({ q, n: (p?.n ?? 0) + 1 })); };
  const fecharLuna = useCallback(() => setLunaAberta(false), []);

  useEffect(() => { if (busca) buscaRef.current?.focus(); }, [busca]);

  let i = 0;
  const criticos = D.alertas.lista.filter((a) => a.nivel === 'critico' && a.situacao === 'PENDENTE').length;

  return (
    <>
      <div id="app" className={'app' + (boot ? ' boot' : '')} aria-busy={carregando}>
        <div className="shell">
          <div className="logo"><Pulso />EcoFluxo</div>
          <header className="top">
            <button className="ib burger" aria-label="Abrir menu lateral" onClick={() => setLateral((s) => !s)}><Icone n="menu" /></button>
            <Abas tela={tela} criticos={criticos} ir={irTela} />
            <div className="acts">
              <form className={'gsearch' + (busca ? ' open' : '')} id="gs" role="search" onSubmit={buscar}>
                <button type="button" aria-label="Buscar dispositivo ou medição" onClick={() => setBusca((s) => !s)}><Icone n="search" /></button>
                <label className="sr" htmlFor="gs-q">Buscar dispositivo ou medição</label>
                <input id="gs-q" ref={buscaRef} type="search" placeholder="Buscar, ex.: temperatura" autoComplete="off" tabIndex={busca ? 0 : -1} />
              </form>
              <button className="ib" aria-label={'Alertas críticos sem confirmação: ' + criticos} onClick={() => irTela('alertas')}>
                <Icone n="bell" />{criticos ? <span className="badge">{criticos}</span> : null}
              </button>
              <button className="avatar" aria-label={'Perfil: ' + USUARIO.person + ', ' + USUARIO.full} onClick={() => { setMenu((m) => { if (!m) void carregarSaude(); return !m; }); }}>{USUARIO.ini}</button>
            </div>
          </header>
          <aside className={'side' + (lateral ? ' open' : '')} aria-label="Menu lateral">
            <h1 style={estilo(i++)}>{USUARIO.greet},<br />{USUARIO.name}!</h1>
            <p className="lead" style={estilo(i++)}>{USUARIO.person} · {USUARIO.full}</p>
            <div className="lbl" style={estilo(i++)}>
              Edifícios<button className="plus" aria-label="Cadastrar edifício" onClick={() => emBreve('Cadastro de edifícios')}><Icone n="plus" cls="xs" /></button>
            </div>
            <button className="sitem on" style={estilo(i++)} aria-pressed onClick={() => setLateral(false)}>
              <Icone n="building" />{edificio}<Icone n="chevD" cls="sm chev" />
            </button>
            <div className="lbl" style={estilo(i++)}>Atalhos</div>
            <button className="sitem" style={estilo(i++)} onClick={() => irTela('alertas')}><Icone n="clock" />Aguardando ação<span className="meta">{D.alertas.pendentes}</span></button>
            <button className="sitem" style={estilo(i++)} onClick={() => irTela('ativos')}><Icone n="off" />Sem comunicação<span className="meta">{D.disponibilidade.desconectados}</span></button>
          </aside>
          <main className={'panel' + (anim ? ' anim' : '')} id="main" ref={mainRef}>
            {tela === 'ativos' ? <TelaAtivos d={ativosD} /> : tela === 'alertas' ? <TelaAlertas d={alertasD} /> : (
              <VisaoGeral
                d={D} edificio={edificio} e={visao} gatilho={gatilho}
                acoes={{ exportar, irPara, mudar: (p) => setVisao((v) => ({ ...v, ...p })) }}
              />
            )}
          </main>
          {menu ? (
            <div className="menu" role="menu">
              <div className="h">
                <span className="avatar">{USUARIO.ini}</span>
                <div><b>{USUARIO.person}</b><small>{USUARIO.full}</small><br /><small>Fluxo ESP32 → EMQX → Supabase</small></div>
              </div>
              {saude ? (
                <>
                  <LinhaFluxo ok={saude.mqtt.conectado} t="Broker EMQX" det={saude.mqtt.conectado ? 'conectado · última mensagem ' + haQuanto(saude.mqtt.ultimaMensagem) : saude.mqtt.erro || 'desconectado'} />
                  <LinhaFluxo
                    ok={!saude.ingestao.ultimoErro} t="Ingestão"
                    det={saude.ingestao.gravadas + ' leituras gravadas' + (saude.ingestao.fila ? ' · ' + saude.ingestao.fila + ' na fila' : '') + (saude.ingestao.naoCadastrados.length ? ' · não cadastrado: ' + saude.ingestao.naoCadastrados.join(', ') : '')}
                  />
                  <LinhaFluxo
                    ok={saude.banco.configurado && !saude.ingestao.ultimoErro} t="Supabase"
                    det={saude.banco.configurado ? saude.ingestao.ultimoErro || 'gravando e servindo o painel' : 'não configurado'}
                  />
                </>
              ) : (
                <LinhaFluxo ok={false} t="Fluxo de dados" det="sem resposta do servidor" />
              )}
              <div className="sep" />
              <button role="menuitem" onClick={recarregar}><Icone n="refresh" cls="sm" />Atualizar agora</button>
              <button role="menuitem" onClick={() => window.open(URL_VISAO_GERAL, '_blank', 'noopener')}><Icone n="doc" cls="sm" />Ver dados em JSON</button>
            </div>
          ) : null}
        </div>
        {!lunaAberta ? (
          <button className="luna-fab" aria-label="Abrir a Luna, agente de IA" onClick={() => abrirLuna()}>
            <LunaAvatar tam="fab" /><span className="luna-tip">Pergunte à Luna</span>
          </button>
        ) : null}
        {lateral ? <div className="scrim side-scrim" style={{ zIndex: 65 }} onClick={() => setLateral(false)} /> : null}
      </div>
      <LunaConversa aberto={lunaAberta} pedido={pedido} dados={recebido ? D : null} edificio={edificio} aoFechar={fecharLuna} aviso={aviso} />
      {toast ? (
        <div className="toast" role="status" key={toast.n}>
          <span className="c"><Icone n="check" cls="xs" /></span><span>{toast.msg}</span>
        </div>
      ) : null}
      <IntroLuna />
    </>
  );
}
