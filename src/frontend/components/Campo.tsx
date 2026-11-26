'use client';
// Visão do Técnico(a) de manutenção (RF08 / RF09), pensada para o celular:
// - fila com os alertas abertos dos prédios dele, do mais crítico ao menos crítico (Tier 1 primeiro);
// - ficha técnica do ativo com a leitura do disparo, o limite, as últimas leituras e o histórico;
// - atendimento: aberto -> em atendimento -> resolvido, com a correção e o número da OS da JLL.
// A plataforma não abre nem fecha OS (RN02): guarda só a referência.
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AlertaTela, AtivoCampo, Campo, FichaAlerta, Nivel } from '@/lib/tipos';
import { buscarFicha, iniciarAtendimento, resolverAlerta } from '@/lib/api';
import { dur, fAuto, haQuanto } from '@/lib/formato';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { quando } from '@/lib/comunicacao';
import { esquemaResolucao, type DadosResolucao } from '@/lib/validacao';
import { Cabecalho, ChipNivel, Icone, LEITURA, LVL, SIT, Estado, iconeDaCategoria, iconeDoTipo } from './ui';

type Filtro = 'all' | 'critico' | 'atencao' | 'andamento';
const ORDEM_ATIVO: Record<Nivel, number> = { critico: 0, atencao: 1, desconectado: 2, normal: 3 };

/** Leitura do alerta: no de comunicação, o valor é o tempo sem leitura. */
const textoLeitura = (a: Pick<AlertaTela, 'categoria' | 'leitura'>) =>
  !a.leitura ? null : a.categoria === 'comunicacao' ? 'sem leitura há ' + dur(Math.round(a.leitura.valor)) : valorLeitura(a.leitura);

const lerAlertaDaUrl = () => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('alerta'));

function ChipSituacao({ s }: { s: AlertaTela['situacao'] }) {
  const cls = s === 'PENDENTE' ? 'sit--aberto' : s === 'CONFIRMADO' ? 'sit--andamento' : 'sit--resolvido';
  const ic = s === 'PENDENTE' ? 'bell' : s === 'CONFIRMADO' ? 'wrench' : 'check';
  return <span className={'chip ' + cls}><Icone n={ic} cls="sm" />{SIT[s]}</span>;
}

function CartaoAlerta({ a, i, abrir }: { a: AlertaTela; i: number; abrir: () => void }) {
  return (
    <article className="acard acard--click" style={{ '--i': i } as CSSProperties} role="button" tabIndex={0} onClick={abrir}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } }} aria-label={'Abrir ficha: ' + a.titulo}>
      <div className="row">
        <span className={'ic ' + a.nivel}><Icone n={iconeDaCategoria(a.categoria)} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>{a.titulo}</b>
          <small>{a.ativo + (a.local ? ' · ' + a.local : '')}</small>
        </div>
        <span className="rb rb--line rb--sm" aria-hidden="true"><Icone n="chev" cls="sm" /></span>
      </div>
      <div className="meta">
        <span className="meta-chips"><ChipNivel nivel={a.nivel} /><ChipSituacao s={a.situacao} />{a.tier1 ? <span className="chip chip--plain">Tier 1</span> : null}</span>
        <small>{(textoLeitura(a) ? textoLeitura(a) + ' · ' : '') + 'aberto há ' + dur(a.haMin)}</small>
      </div>
    </article>
  );
}

function CartaoAtivo({ a, i }: { a: AtivoCampo; i: number }) {
  return (
    <article className="acard" style={{ '--i': i } as CSSProperties}>
      <div className="row">
        <span className={'ic ' + a.estado}><Icone n={iconeDoTipo(a.tipo)} /></span>
        <div style={{ flex: 1, minWidth: 0 }}><b>{a.nome}</b><small>{a.codigo + (a.local ? ' · ' + a.local : '')}</small></div>
      </div>
      <div className="meta">
        <ChipNivel nivel={a.estado} />
        <small>{a.principal ? nomeMedicao(a.principal.medicao) + ': ' + valorLeitura(a.principal) + ' · ' + haQuanto(a.principal.em) : 'Sem leitura · ' + haQuanto(a.ultimaComunicacao)}</small>
      </div>
    </article>
  );
}

/* ===== Ficha técnica e atendimento ===== */
function Ficha({ id, voltar, aviso, aoMudar }: { id: string; voltar: () => void; aviso: (m: string) => void; aoMudar: () => void }) {
  const [f, setF] = useState<FichaAlerta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<DadosResolucao>({ resolver: zodResolver(esquemaResolucao), defaultValues: { descricao: '', os: '' } });

  const carregar = useCallback(async () => {
    const r = await buscarFicha(id);
    setF(r); setCarregando(false);
    if (!r) setErro('Alerta não encontrado ou fora dos seus prédios.');
  }, [id]);
  useEffect(() => { setCarregando(true); setErro(''); void carregar(); }, [carregar]);

  const iniciar = async () => {
    setSalvando(true); setErro('');
    try { await iniciarAtendimento(id); aviso('Atendimento iniciado. O alerta está em atendimento.'); await carregar(); aoMudar(); }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };
  const resolverAgora = async (dados: DadosResolucao) => {
    setSalvando(true); setErro('');
    try { await resolverAlerta(id, dados); reset(); aviso('Correção registrada. Alerta resolvido.'); await carregar(); aoMudar(); }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };

  if (carregando) return <div className="empty">Carregando a ficha técnica…</div>;
  if (!f) return (<><button className="back" onClick={voltar}><Icone n="chevL" cls="sm" />Voltar à fila</button><div className="empty">{erro}</div></>);
  const a = f.alerta, at = f.ativo, l = f.limiar;
  const un = (u: string) => (u === 'C' ? '°C' : u === 'bool' ? '' : u);
  const limiteTxt = l ? [l.atencao !== null ? 'Atenção ' + (l.sentido === 'abaixo' ? '< ' : '≥ ') + fAuto(l.atencao) : null, l.critico !== null ? 'Crítico ' + (l.sentido === 'abaixo' ? '< ' : '≥ ') + fAuto(l.critico) : null].filter(Boolean).join(' · ') + (a.leitura ? ' ' + un(a.leitura.unidade) : '') : '—';

  return (
    <div className="ficha">
      <div className="ficha-topo">
        <button className="back" onClick={voltar}><Icone n="chevL" cls="sm" />Voltar à fila</button>
        <button className="back" onClick={() => window.print()}><Icone n="printer" cls="sm" />Imprimir ficha</button>
      </div>

      <section className="card ficha-cab">
        <div className="eyebrow">Ficha técnica do ativo</div>
        <h2>{at.nome}</h2>
        <div className="meta-chips"><ChipNivel nivel={a.nivel} /><ChipSituacao s={a.situacao} />{at.tier1 ? <span className="chip chip--plain">Tier 1</span> : null}{a.escalonado ? <span className="chip chip--esc"><Icone n="bell" cls="sm" />Escalonado</span> : null}</div>
        <div className={'ficha-alerta nivel-' + a.nivel}>
          <span className={'av lv-' + a.nivel}><Icone n={iconeDaCategoria(a.categoria)} /></span>
          <div><b>{a.titulo}</b><span>{a.mensagem}</span><small>{(a.nomeCategoria ?? 'Alerta') + ' · aberto ' + quando(a.criadoEm) + ' (há ' + dur(a.haMin) + ')'}</small></div>
        </div>
      </section>

      <dl className="tiles ficha-tiles">
        <div className="wide"><dt>Localização</dt><dd>{[at.edificio, at.local, at.andar].filter(Boolean).join(' · ')}</dd></div>
        <div><dt>Código do ativo</dt><dd>{at.codigo}</dd></div>
        <div><dt>{a.categoria === 'comunicacao' ? 'Tempo sem leitura' : 'Leitura no disparo'}</dt><dd>{a.categoria === 'comunicacao' && a.leitura ? dur(Math.round(a.leitura.valor)) : a.leitura ? valorLeitura(a.leitura) : '—'}</dd></div>
        <div className="wide"><dt>Limite configurado</dt><dd>{a.categoria === 'comunicacao' ? '3 ciclos sem leitura (30 s na bancada)' : limiteTxt}{a.categoria === 'comunicacao' ? <small className="fonte">Regra de comunicação (RF07)</small> : l ? <small className="fonte">{l.fonte}</small> : null}</dd></div>
        <div><dt>Dispositivo</dt><dd>{at.dispositivo ?? '—'}</dd></div>
        <div><dt>Última comunicação</dt><dd>{haQuanto(at.ultimaComunicacao)}</dd></div>
      </dl>

      <section className="card ficha-acao" aria-label="Atendimento do alerta">
        <h3>Atendimento</h3>
        {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
        {a.situacao === 'PENDENTE' ? (
          <>
            <p className="cap">Ao iniciar, o alerta sai de "Aberto" e passa a "Em atendimento" no seu nome. A coordenação vê a mudança na hora.</p>
            <button className="btn btn--cta btn--bloco" onClick={iniciar} disabled={salvando}><Icone n="wrench" cls="sm" />{salvando ? 'Salvando…' : 'Iniciar atendimento'}</button>
          </>
        ) : a.situacao === 'CONFIRMADO' ? (
          <form noValidate onSubmit={handleSubmit(resolverAgora)} className="ficha-form">
            <label className="fld">
              <span>O que foi feito</span>
              <textarea className="inp inp--area" rows={4} placeholder="Ex.: limpeza do filtro e ajuste do setpoint para 24 °C" {...register('descricao')} aria-invalid={!!errors.descricao} disabled={salvando} />
              {errors.descricao ? <span className="fld-erro" role="alert">{errors.descricao.message}</span> : null}
            </label>
            <label className="fld">
              <span>Nº da OS no sistema da JLL</span>
              <input className="inp" placeholder="Ex.: OS-2026-0042" autoCapitalize="characters" {...register('os')} aria-invalid={!!errors.os} disabled={salvando} />
              {errors.os ? <span className="fld-erro" role="alert">{errors.os.message}</span> : null}
            </label>
            <p className="cap"><Icone n="info" cls="xs" /> A OS continua no sistema da JLL; aqui fica só a referência.</p>
            <button className="btn btn--cta btn--bloco" type="submit" disabled={salvando}><Icone n="check" cls="sm" />{salvando ? 'Salvando…' : 'Registrar correção e resolver'}</button>
          </form>
        ) : (
          <div className="ficha-nota">
            <ChipSituacao s="RESOLVIDO" />
            {a.nota?.os ? <p><b>OS JLL:</b> {a.nota.os}</p> : null}
            {a.nota?.descricao ? <p>{a.nota.descricao}</p> : null}
            {a.resolvidoEm ? <small className="cap">Resolvido {quando(a.resolvidoEm)}</small> : null}
          </div>
        )}
      </section>

      <div className="grid g2 ficha-grade">
        <section className="card" aria-label="Histórico de eventos">
          <h3 style={{ marginBottom: 12 }}>Histórico de eventos</h3>
          <ul className="tl">
            {f.historico.map((h, i) => <li key={i}>{h.texto}<small>{quando(h.em) + ' · ' + h.por + (h.detalhe ? ' · ' + h.detalhe : '')}</small></li>)}
          </ul>
          {f.anteriores.length ? (
            <>
              <h4 className="ficha-sub">Ocorrências anteriores neste ativo</h4>
              <ul className="plist">
                {f.anteriores.map((o) => (
                  <li key={o.id}><span className={'av lv-' + o.nivel}><Icone n={LVL[o.nivel].i} /></span><div className="t"><b>{o.titulo}</b><small>{SIT[o.situacao] + ' · ' + quando(o.criadoEm) + (o.nota?.os ? ' · OS ' + o.nota.os : '')}</small></div></li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
        <section className="card" aria-label="Últimas leituras do ativo">
          <h3 style={{ marginBottom: 12 }}>Últimas leituras do ativo</h3>
          {f.leituras.length ? (
            <ul className="plist">
              {f.leituras.map((x) => (
                <li key={x.medicao}><div className="t"><b>{nomeMedicao(x.medicao) + ': ' + valorLeitura(x)}</b><small>{x.sensor + ' · ' + haQuanto(x.em)}</small></div><Estado a={LEITURA[x.status]} /></li>
              ))}
            </ul>
          ) : <div className="empty">Sem leituras recentes deste ativo.</div>}
        </section>
      </div>
    </div>
  );
}

/* ===== Fila de campo ===== */
export function TelaCampo({ d, edificio, perguntar, recarregar, aviso }: { d: Campo | null; edificio: string; perguntar: (q: string) => void; recarregar: () => void; aviso: (m: string) => void }) {
  const [filtro, setFiltro] = useState<Filtro>('all');
  const [aberto, setAberto] = useState<string | null>(null);

  // A ficha aberta fica na URL (?alerta=), para o voltar do celular funcionar.
  useEffect(() => {
    setAberto(lerAlertaDaUrl());
    const f = () => setAberto(lerAlertaDaUrl());
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);
  const abrir = (id: string) => { history.pushState(null, '', '/campo?alerta=' + encodeURIComponent(id)); setAberto(id); window.scrollTo({ top: 0 }); };
  const voltar = () => { history.pushState(null, '', '/campo'); setAberto(null); recarregar(); };

  if (aberto) return <Ficha id={aberto} voltar={voltar} aviso={aviso} aoMudar={recarregar} />;

  const alertas = d?.alertas ?? [];
  const lista = alertas.filter((a) => filtro === 'all' || (filtro === 'andamento' ? a.situacao === 'CONFIRMADO' : a.nivel === filtro));
  const abertos = alertas.filter((a) => a.situacao === 'PENDENTE').length, andamento = alertas.length - abertos;
  const ativos = (d?.ativos ?? []).slice().sort((a, b) => ORDEM_ATIVO[a.estado] - ORDEM_ATIVO[b.estado] || a.nome.localeCompare(b.nome));
  const semPredio = d && !(d.predios ?? []).length;
  const conta = (f: Filtro) => alertas.filter((a) => f === 'all' || (f === 'andamento' ? a.situacao === 'CONFIRMADO' : a.nivel === f)).length;

  return (
    <>
      <Cabecalho
        titulo="Fila de campo" crumb={'Manutenção · ' + ((d?.predios ?? []).join(', ') || edificio)}
        acoes={<button className="btn btn--outline" onClick={() => perguntar('Qual alerta devo atender primeiro?')}><Icone n="sparkle" cls="sm" />Perguntar à Luna</button>}
      />
      {semPredio ? <div className="empty">Nenhum prédio está sob a sua responsabilidade. Fale com a gestão de facilities.</div> : (
        <>
          <section className="card card--dark kpi fila-kpi">
            <div className="top-row"><span className="tag tag--dark">Pendentes na sua fila</span></div>
            <div className="big num">{d ? abertos : '—'}</div>
            <div className="kst ok"><Icone n={abertos ? 'bell' : 'check'} />{abertos ? 'alerta' + (abertos === 1 ? '' : 's') + ' aguardando atendimento' + (andamento ? ' · ' + andamento + ' em atendimento' : '') : andamento ? andamento + ' em atendimento' : 'Nenhum alerta aberto'}</div>
          </section>

          <section className="card" aria-label="Alertas da fila">
            <div className="chead"><div><h3>Alertas</h3><div className="cap">Do mais crítico ao menos crítico · toque para abrir a ficha</div></div></div>
            <div className="mfilt" role="group" aria-label="Filtrar alertas" style={{ marginBottom: 12 }}>
              {([['all', 'Todos'], ['critico', 'Crítico'], ['atencao', 'Atenção'], ['andamento', 'Em atendimento']] as [Filtro, string][]).map(([k, t]) => (
                <button key={k} className="stchip" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t}<span className="n">{conta(k)}</span></button>
              ))}
            </div>
            <div className="clist">
              {lista.length ? lista.map((a, i) => <CartaoAlerta key={a.id} a={a} i={i} abrir={() => abrir(a.id)} />) : (
                <div className="empty">{d ? 'Nenhum alerta aberto nos seus prédios.' : 'Carregando a fila…'}</div>
              )}
            </div>
          </section>

          <section className="card" aria-label="Estado dos ativos">
            <div className="chead"><div><h3>Estado dos ativos</h3><div className="cap">Última leitura de cada ativo</div></div></div>
            <div className="clist">
              {ativos.length ? ativos.map((a, i) => <CartaoAtivo key={a.id} a={a} i={i} />) : <div className="empty">{d ? 'Nenhum ativo nos seus prédios.' : 'Carregando os ativos…'}</div>}
            </div>
          </section>
        </>
      )}
    </>
  );
}
