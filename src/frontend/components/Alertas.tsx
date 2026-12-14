'use client';
// Central de alertas e avisos do gestor(a) de facilities (RF08 / RF09): os registros dos últimos 30 dias,
// separados em alertas (falhas e anomalias que pedem ação) e avisos (informativos: dispositivo sem
// comunicação e avisos da gestão), com filtro de situação (abertos ou resolvidos). A lista já vem na
// ordem de atendimento: Crítico, HVAC (RN03), Tier 1 (RNF02), e chega sozinha pelos eventos em tempo
// real. Cada linha abre a ficha somente leitura, com o histórico e o registro do técnico (correção e
// número da OS da JLL).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AlertaTela, Alertas as Dados, FichaAlerta } from '@/lib/tipos';
import { buscarDetalheAlerta } from '@/lib/api';
import { dur } from '@/lib/formato';
import { quando } from '@/lib/comunicacao';
import { agruparEixos, nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { leituraDoAlerta } from '@/lib/leituraAlerta';
import { Cabecalho, ChipNivel, ContadorEscalonamento, Estado, Icone, LEITURA, Paginador, Rb, SIT, Segmentado, SeloNatureza, iconeDaCategoria, useDialogo, type NomeIcone } from './ui';

const POR_PAGINA = 8;
type Tipo = 'alerta' | 'aviso';
type Situacao = 'abertos' | 'resolvidos' | 'all';
const tipoDe = (a: AlertaTela): Tipo => a.tipo ?? (a.categoria === 'comunicacao' || a.categoria === 'aviso' ? 'aviso' : 'alerta');
const aberto = (a: AlertaTela) => a.situacao !== 'RESOLVIDO';
const classeSituacao = (s: AlertaTela['situacao']) => (s === 'PENDENTE' ? 'sit--aberto' : s === 'CONFIRMADO' ? 'sit--andamento' : 'sit--resolvido');

function Resumo({ icone, rotulo, valor, detalhe, escuro }: { icone: NomeIcone; rotulo: string; valor: number | string; detalhe: string; escuro?: boolean }) {
  return (
    <section className={'card kpi central-kpi' + (escuro ? ' card--dark' : '')}>
      <div className="top-row"><span className={'rb ' + (escuro ? 'rb--dark' : 'rb--line') + ' rb--sm'} aria-hidden="true"><Icone n={icone} cls="sm" /></span><span className="lb">{rotulo}</span></div>
      <div className="big num">{valor}</div>
      <div className="cap">{detalhe}</div>
    </section>
  );
}

/** Ficha somente leitura do alerta: o que aconteceu, quem atendeu e o que foi feito. */
function DetalheAlerta({ id, versao, aoFechar }: { id: string; versao: number; aoFechar: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [f, setF] = useState<FichaAlerta | null>(null);
  const [erro, setErro] = useState('');
  useDialogo(ref, aoFechar, 'button');
  useEffect(() => {
    let vivo = true;
    setF(null); setErro('');
    void buscarDetalheAlerta(id).then((r) => {
      if (!vivo) return;
      if (r.ficha) setF(r.ficha);
      else setErro(r.erro === 'rede' ? 'Sem conexão com a plataforma. Tente de novo.' : 'Alerta não encontrado.');
    });
    return () => { vivo = false; };
  }, [id]);
  // Evento em tempo real (alerta escalonado, atendido ou resolvido) com a ficha aberta: atualiza sem
  // piscar a tela. Só enquanto o alerta está aberto: resolvido não muda mais.
  const aberta = f?.alerta.situacao !== 'RESOLVIDO';
  useEffect(() => {
    if (!versao || !aberta) return;
    let vivo = true;
    void buscarDetalheAlerta(id).then((r) => { if (vivo && r.ficha) setF(r.ficha); });
    return () => { vivo = false; };
  }, [versao, id, aberta]);
  const a = f?.alerta, at = f?.ativo;
  const r = f ? leituraDoAlerta(f) : null;
  return (
    <>
      <div className="scrim" onClick={aoFechar} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="det-t" ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div><div className="eyebrow">{a ? (tipoDe(a) === 'aviso' ? 'Aviso' : 'Alerta') + ' · ' + (at?.codigo ?? '') : 'Ficha do alerta'}</div><h3 id="det-t">{a?.titulo ?? 'Carregando…'}</h3></div>
          <Rb icone="x" label="Fechar" cls="rb--line" onClick={aoFechar} />
        </div>
        {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
        {a && at && f ? (
          <>
            <div className="meta-chips">
              <SeloNatureza a={a} />
              <ChipNivel nivel={a.nivel} />
              <span className={'chip ' + classeSituacao(a.situacao)}>{SIT[a.situacao]}</span>
              {a.hvac ? <span className="chip chip--esc">HVAC</span> : null}
              {a.escalonado && a.situacao !== 'PENDENTE' ? <span className="chip chip--esc"><Icone n="bell" cls="sm" />Escalonado</span> : null}
              <ContadorEscalonamento a={a} />
            </div>
            {r?.criticoPorTempo ? <p className="det-nota"><Icone n="bell" cls="xs" />Crítico por tempo: ficou sem atendimento além do prazo. O valor está na faixa de atenção.</p> : null}
            <dl className="tiles" style={{ margin: 0 }}>
              {r?.disparo ? (
                <>
                  <div><dt>No disparo</dt><dd className="num">{r.disparo}{r.limite ? <small className="fonte">limite {r.limite}</small> : null}</dd></div>
                  <div><dt>Agora</dt><dd className="num">{r.agora ? r.agora.texto : '—'}{r.agora ? <small className={'fonte' + (r.agora.dentro ? ' fonte--ok' : '')}>{r.agora.falha ? 'falha de sensor' : r.agora.dentro === null ? quando(r.agora.em) : r.agora.dentro ? 'voltou ao normal' : 'ainda fora do limite'}</small> : <small className="fonte">sem leitura recente</small>}</dd></div>
                </>
              ) : (
                <div className="wide"><dt>{tipoDe(a) === 'aviso' ? 'Aviso' : 'O que houve'}</dt><dd>{a.mensagem}</dd></div>
              )}
              <div><dt>Aberto</dt><dd>{'há ' + dur(a.haMin)}<small className="fonte">{quando(a.criadoEm)}</small></dd></div>
              <div><dt>Responsável</dt><dd>{a.responsavel ?? (a.situacao === 'PENDENTE' ? 'Ninguém ainda' : '—')}{a.enviadoPor ? <small className="fonte">{'Enviado por ' + a.enviadoPor}</small> : null}</dd></div>
              <div className="wide"><dt>Ativo</dt><dd>{at.nome}<small className="fonte">{[at.edificio, at.local, at.andar].filter(Boolean).join(' · ')}</small></dd></div>
              {r?.faixa ? <div className="wide"><dt>Faixa configurada</dt><dd>{r.faixa}{r.fonte ? <small className="fonte">{r.fonte}</small> : null}</dd></div> : null}
            </dl>
            <section className="det-registro" aria-label="Registro do atendimento">
              <h4>Atendimento</h4>
              {a.situacao === 'RESOLVIDO' ? (
                <>
                  <p>{a.nota?.descricao ?? 'Sem descrição registrada.'}</p>
                  <small className="cap">{[a.nota?.os ? 'OS JLL ' + a.nota.os : null, a.resolvidoEm ? 'resolvido ' + quando(a.resolvidoEm) + (a.responsavel ? ' por ' + a.responsavel : '') : null].filter(Boolean).join(' · ')}</small>
                </>
              ) : (
                <p className="cap" style={{ margin: 0 }}>{a.situacao === 'CONFIRMADO' ? 'Em andamento' + (a.responsavel ? ' com ' + a.responsavel : '') + '. A correção e a OS aparecem aqui ao concluir.' : 'Aguardando um técnico iniciar.'}</p>
              )}
            </section>
            <div>
              <h4 style={{ margin: '0 0 12px', fontWeight: 500 }}>Histórico</h4>
              <ul className="tl">
                {f.historico.map((h, i) => <li key={i}>{h.texto}<small>{quando(h.em) + ' · ' + h.por + (h.detalhe ? ' · ' + h.detalhe : '')}</small></li>)}
              </ul>
            </div>
            {r?.outras.length ? (
              <details className="det-mais">
                <summary>{'Outras leituras do ativo (' + r.outras.length + ')'}</summary>
                <ul className="plist">
                  {agruparEixos(r.outras).map((x) => <li key={x.medicao}><div className="t"><b>{nomeMedicao(x.medicao) + ': ' + valorLeitura(x)}</b><small>{(x.eixos ? 'eixos ' + x.eixos + ' · ' : '') + x.sensor + ' · ' + quando(x.em)}</small></div><Estado a={LEITURA[x.status]} /></li>)}
                </ul>
              </details>
            ) : null}
          </>
        ) : !erro ? <div className="empty">Carregando a ficha…</div> : null}
        <div style={{ marginTop: 'auto', display: 'flex', gap: 10 }}>
          <button className="btn btn--soft" style={{ flex: 1 }} onClick={aoFechar}>Fechar</button>
        </div>
      </aside>
    </>
  );
}

export function TelaAlertas({ d, abrirId, aoAbrir, versao = 0 }: { d: Dados | null; abrirId?: string | null; aoAbrir?: (id: string | null) => void; versao?: number }) {
  const [tipo, setTipo] = useState<Tipo>('alerta');
  const [sit, setSit] = useState<Situacao>('abertos');
  const [pagina, setPagina] = useState(1);
  const [selecionado, setSelecionado] = useState<string | null>(abrirId ?? null);
  // Vindo do sino: abre a ficha do alerta escolhido.
  useEffect(() => { if (abrirId) setSelecionado(abrirId); }, [abrirId]);
  const abrir = (id: string | null) => { setSelecionado(id); aoAbrir?.(id); };

  const todos = d?.alertas ?? [];
  const alertas = todos.filter((a) => tipoDe(a) === 'alerta'), avisos = todos.filter((a) => tipoDe(a) === 'aviso');
  const abertosA = alertas.filter(aberto), abertosV = avisos.filter(aberto);
  const doTipo = tipo === 'alerta' ? alertas : avisos;
  const linhas = doTipo.filter((a) => sit === 'all' || (sit === 'abertos' ? aberto(a) : !aberto(a)));
  const paginas = Math.max(1, Math.ceil(linhas.length / POR_PAGINA)), pg = Math.min(pagina, paginas);
  const pagLinhas = linhas.slice((pg - 1) * POR_PAGINA, pg * POR_PAGINA);
  const mudar = <T,>(f: (v: T) => void) => (v: T) => { f(v); setPagina(1); };
  const ehAviso = tipo === 'aviso';

  return (
    <>
      <Cabecalho
        titulo="Central de alertas" crumb="Alertas e avisos"
        eyebrow={'Últimos ' + (d?.dias ?? 30) + ' dias · atualiza sozinha'}
        acoes={<Segmentado chave="central-tipo" valor={tipo} label="Alertas ou avisos" opcoes={[['alerta', 'Alertas · ' + abertosA.length], ['aviso', 'Avisos · ' + abertosV.length]]} aoMudar={mudar(setTipo)} />}
      />
      <div className="grid g4">
        <Resumo escuro icone="oct" rotulo="Alertas críticos abertos" valor={d ? abertosA.filter((a) => a.nivel === 'critico').length : '—'} detalhe={abertosA.filter((a) => a.hvac).length + ' de HVAC (prioridade)'} />
        <Resumo icone="tri" rotulo="Alertas abertos" valor={d ? abertosA.length : '—'} detalhe={abertosA.filter((a) => a.situacao === 'CONFIRMADO').length + ' em atendimento'} />
        <Resumo icone="info" rotulo="Avisos abertos" valor={d ? abertosV.length : '—'} detalhe="Comunicação e avisos da gestão" />
        <Resumo icone="check" rotulo="Resolvidos" valor={d ? todos.filter((a) => !aberto(a)).length : '—'} detalhe="Abra para ler o que o técnico fez" />
      </div>

      <section className={'card' + (ehAviso ? ' central--avisos' : '')} aria-label={ehAviso ? 'Avisos' : 'Alertas'}>
        <div className="chead">
          <div>
            <h3>{ehAviso ? 'Avisos informativos' : 'Alertas de falha e anomalia'}</h3>
            <div className="cap">{ehAviso ? 'Dispositivos sem comunicação e avisos enviados pela gestão aos técnicos' : 'Leituras fora do limite: o técnico do prédio recebe e atende'}</div>
          </div>
          <Segmentado chave="central-sit" valor={sit} label="Situação" opcoes={[['abertos', 'Abertos'], ['resolvidos', 'Resolvidos'], ['all', 'Todos']]} aoMudar={mudar(setSit)} />
        </div>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Ocorrência</th><th>Severidade</th><th>Ativo</th><th>Situação</th><th className="r">Horário</th></tr></thead>
            <tbody>
              {pagLinhas.length ? pagLinhas.map((a, i) => (
                <tr key={a.id} className="click" style={{ '--r': i } as CSSProperties} role="button" tabIndex={0} aria-label={'Abrir a ficha: ' + a.titulo}
                  onClick={() => abrir(a.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(a.id); } }}>
                  <td>
                    <div className="who">
                      <span className={'av ' + (ehAviso ? 'lv-aviso' : 'lv-' + a.nivel)} title={a.nomeCategoria}><Icone n={iconeDaCategoria(a.categoria)} /></span>
                      <div><b>{a.titulo}</b><SeloNatureza a={a} /><small>{(a.nomeCategoria ?? '') + (a.leitura && !ehAviso ? ' · ' + nomeMedicao(a.medicao) + ' ' + valorLeitura(a.leitura) : '')}</small></div>
                    </div>
                  </td>
                  <td><span className="meta-chips"><ChipNivel nivel={a.nivel} />{a.hvac && !ehAviso ? <span className="chip chip--esc" title="RN03: climatização tem prioridade">HVAC</span> : null}</span></td>
                  <td>{a.ativo}<small style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>{a.codigo + (a.predio ? ' · ' + a.predio : '')}</small></td>
                  <td>
                    <span className={'chip ' + classeSituacao(a.situacao)}>{SIT[a.situacao]}</span>
                    {a.escalonado && a.situacao !== 'PENDENTE' ? <> <span className="chip chip--esc"><Icone n="bell" cls="sm" />Escalonado</span></> : null}
                    <ContadorEscalonamento a={a} />
                  </td>
                  <td className="r" style={{ whiteSpace: 'nowrap' }}><span className="num">{quando(a.criadoEm)}</span><small style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>{a.haMin < 1 ? 'agora' : 'há ' + dur(a.haMin)}</small></td>
                </tr>
              )) : (
                <tr><td colSpan={5}><div className="empty">{doTipo.length ? (sit === 'resolvidos' ? 'Nenhum resolvido nos últimos 30 dias.' : 'Nenhum aberto agora.') : ehAviso ? 'Nenhum aviso nos últimos 30 dias.' : 'Nenhum alerta nos últimos 30 dias.'}</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginador pagina={pg} paginas={paginas} exibidos={pagLinhas.length} total={linhas.length} mudar={setPagina} />
      </section>
      {selecionado ? <DetalheAlerta id={selecionado} versao={versao} aoFechar={() => abrir(null)} /> : null}
    </>
  );
}
