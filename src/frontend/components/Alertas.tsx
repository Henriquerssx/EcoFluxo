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
import { AreaRolavel, Cabecalho, ChipNivel, ContadorEscalonamento, Estado, Icone, LEITURA, Paginador, Rb, SIT, Segmentado, SeloNatureza, iconeDaCategoria, useDialogo, type NomeIcone } from './ui';
import { useIdioma } from './IdiomaProvider';

const POR_PAGINA = 8;
type Tipo = 'alerta' | 'aviso';
type Situacao = 'abertos' | 'resolvidos' | 'all';
const tipoDe = (a: AlertaTela): Tipo => a.tipo ?? (a.categoria === 'comunicacao' || a.categoria === 'aviso' ? 'aviso' : 'alerta');
const aberto = (a: AlertaTela) => a.situacao !== 'RESOLVIDO';
/** Aviso escrito pelo gestor: título e mensagem são texto digitado (não traduz). */
const doGestor = (a: AlertaTela) => a.categoria === 'aviso';
/** Título na tela: o do motor de alertas traduz; o do aviso do gestor fica como foi escrito. */
const tituloNaTela = (a: AlertaTela, t: (s: string) => string) => (doGestor(a) ? a.titulo : t(a.titulo));
/** Botão sem aparência própria (o nome da ocorrência na tabela): o foco usa o :focus-visible global. */
const classeSituacao = (s: AlertaTela['situacao']) => (s === 'PENDENTE' ? 'sit--aberto' : s === 'CONFIRMADO' ? 'sit--andamento' : 'sit--resolvido');

function Resumo({ icone, rotulo, valor, detalhe, escuro }: { icone: NomeIcone; rotulo: string; valor: number | string; detalhe: string; escuro?: boolean }) {
  const { t } = useIdioma();
  return (
    <section className={'card kpi central-kpi' + (escuro ? ' card--dark' : '')}>
      <div className="top-row"><span className={'rb ' + (escuro ? 'rb--dark' : 'rb--line') + ' rb--sm'} aria-hidden="true"><Icone n={icone} cls="sm" /></span><span className="lb">{t(rotulo)}</span></div>
      <div className="big num">{typeof valor === 'string' ? t(valor) : valor}</div>
      <div className="cap">{t(detalhe)}</div>
    </section>
  );
}

/** Ficha somente leitura do alerta: o que aconteceu, quem atendeu e o que foi feito. */
function DetalheAlerta({ id, versao, aoFechar }: { id: string; versao: number; aoFechar: () => void }) {
  const { t } = useIdioma();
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
      <div className="scrim" role="presentation" onClick={aoFechar} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="det-t" ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div><div className="eyebrow">{a ? t(tipoDe(a) === 'aviso' ? 'Aviso' : 'Alerta') + ' · ' + (at?.codigo ?? '') : t('Ficha do alerta')}</div><h3 id="det-t">{a ? tituloNaTela(a, t) : t('Carregando…')}</h3></div>
          <Rb icone="x" label="Fechar" cls="rb--line" onClick={aoFechar} />
        </div>
        {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{t(erro)}</div> : null}
        {a && at && f ? (
          <>
            <div className="meta-chips">
              <SeloNatureza a={a} />
              <ChipNivel nivel={a.nivel} />
              <span className={'chip ' + classeSituacao(a.situacao)}>{t(SIT[a.situacao])}</span>
              {a.hvac ? <span className="chip chip--esc">{t('HVAC')}</span> : null}
              {a.escalonado && a.situacao !== 'PENDENTE' ? <span className="chip chip--esc"><Icone n="bell" cls="sm" />{t('Escalonado')}</span> : null}
              <ContadorEscalonamento a={a} />
            </div>
            {r?.criticoPorTempo ? <p className="det-nota"><Icone n="bell" cls="xs" />{t('Crítico por tempo: ficou sem atendimento além do prazo. O valor está na faixa de atenção.')}</p> : null}
            <dl className="tiles" style={{ margin: 0 }}>
              {r?.disparo ? (
                <>
                  <div><dt>{t('No disparo')}</dt><dd className="num">{t(r.disparo)}{r.limite ? <small className="fonte">{t('limite ')}{t(r.limite)}</small> : null}</dd></div>
                  <div><dt>{t('Agora')}</dt><dd className="num">{t(r.agora ? r.agora.texto : '—')}{r.agora ? <small className={'fonte' + (r.agora.dentro ? ' fonte--ok' : '')}>{t(r.agora.falha ? 'falha de sensor' : r.agora.dentro === null ? quando(r.agora.em) : r.agora.dentro ? 'voltou ao normal' : 'ainda fora do limite')}</small> : <small className="fonte">{t('sem leitura recente')}</small>}</dd></div>
                </>
              ) : (
                <div className="wide"><dt>{t(tipoDe(a) === 'aviso' ? 'Aviso' : 'O que houve')}</dt><dd>{doGestor(a) ? a.mensagem : t(a.mensagem)}</dd></div>
              )}
              <div><dt>{t('Aberto')}</dt><dd>{t('há ' + dur(a.haMin))}<small className="fonte">{t(quando(a.criadoEm))}</small></dd></div>
              <div><dt>{t('Responsável')}</dt><dd>{a.responsavel ?? t(a.situacao === 'PENDENTE' ? 'Ninguém ainda' : '—')}{a.enviadoPor ? <small className="fonte">{t('Enviado por ' + a.enviadoPor)}</small> : null}</dd></div>
              <div className="wide"><dt>{t('Ativo')}</dt><dd>{at.nome}<small className="fonte">{[at.edificio, at.local, at.andar].filter(Boolean).join(' · ')}</small></dd></div>
              {r?.faixa ? <div className="wide"><dt>{t('Faixa configurada')}</dt><dd>{t(r.faixa)}{r.fonte ? <small className="fonte">{t(r.fonte)}</small> : null}</dd></div> : null}
            </dl>
            <section className="det-registro" aria-labelledby="det-atend">
              <h4 id="det-atend">{t('Atendimento')}</h4>
              {a.situacao === 'RESOLVIDO' ? (
                <>
                  <p>{a.nota?.descricao ?? t('Sem descrição registrada.')}</p>
                  <small className="cap">{t([a.nota?.os ? 'OS JLL ' + a.nota.os : null, a.resolvidoEm ? 'resolvido ' + quando(a.resolvidoEm) + (a.responsavel ? ' por ' + a.responsavel : '') : null].filter(Boolean).join(' · '))}</small>
                </>
              ) : (
                <p className="cap" style={{ margin: 0 }}>{t(a.situacao === 'CONFIRMADO' ? 'Em andamento' + (a.responsavel ? ' com ' + a.responsavel : '') + '. A correção e a OS aparecem aqui ao concluir.' : 'Aguardando um técnico iniciar.')}</p>
              )}
            </section>
            <div>
              <h4 style={{ margin: '0 0 12px', fontWeight: 500 }}>{t('Histórico')}</h4>
              <ul className="tl">
                {f.historico.map((h, i) => <li key={i}>{t(h.texto)}<small>{t(quando(h.em) + ' · ' + h.por + (h.detalhe ? ' · ' + h.detalhe : ''))}</small></li>)}
              </ul>
            </div>
            {r?.outras.length ? (
              <details className="det-mais">
                <summary>{t('Outras leituras do ativo (' + r.outras.length + ')')}</summary>
                <ul className="plist">
                  {agruparEixos(r.outras).map((x) => <li key={x.medicao}><div className="t"><b>{t(nomeMedicao(x.medicao) + ': ' + valorLeitura(x))}</b><small>{t((x.eixos ? 'eixos ' + x.eixos + ' · ' : '') + x.sensor + ' · ' + quando(x.em))}</small></div><Estado a={LEITURA[x.status]} /></li>)}
                </ul>
              </details>
            ) : null}
          </>
        ) : !erro ? <div className="empty" role="status">{t('Carregando a ficha…')}</div> : null}
        <div style={{ marginTop: 'auto', display: 'flex', gap: 10 }}>
          <button className="btn btn--soft" style={{ flex: 1 }} onClick={aoFechar}>{t('Fechar')}</button>
        </div>
      </aside>
    </>
  );
}

export function TelaAlertas({ d, abrirId, aoAbrir, versao = 0 }: { d: Dados | null; abrirId?: string | null; aoAbrir?: (id: string | null) => void; versao?: number }) {
  const { t } = useIdioma();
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

      <section className={'card' + (ehAviso ? ' central--avisos' : '')} aria-labelledby="central-tit">
        <div className="chead">
          <div>
            <h3 id="central-tit">{t(ehAviso ? 'Avisos informativos' : 'Alertas de falha e anomalia')}</h3>
            <div className="cap">{t(ehAviso ? 'Dispositivos sem comunicação e avisos da gestão' : 'Leituras fora do limite, atendidas pelo técnico do prédio')}</div>
          </div>
          <Segmentado chave="central-sit" valor={sit} label="Situação" opcoes={[['abertos', 'Abertos'], ['resolvidos', 'Resolvidos'], ['all', 'Todos']]} aoMudar={mudar(setSit)} />
        </div>
        <AreaRolavel rotuloId="central-tit">
          <table className="tbl" aria-labelledby="central-tit">
            <thead><tr><th scope="col">{t('Ocorrência')}</th><th scope="col">{t('Severidade')}</th><th scope="col">{t('Ativo')}</th><th scope="col">{t('Situação')}</th><th scope="col" className="r">{t('Horário')}</th></tr></thead>
            <tbody>
              {pagLinhas.length ? pagLinhas.map((a, i) => (
                // A linha inteira abre a ficha com o mouse; no teclado e no leitor de tela, o botão do nome.
                <tr key={a.id} className="click" style={{ '--r': i } as CSSProperties} onClick={() => abrir(a.id)}>
                  <td>
                    <div className="who">
                      <span className={'av ' + (ehAviso ? 'lv-aviso' : 'lv-' + a.nivel)} title={a.nomeCategoria && t(a.nomeCategoria)}><Icone n={iconeDaCategoria(a.categoria)} /></span>
                      <div><button type="button" className="btn-texto" aria-haspopup="dialog" data-alerta={a.id} onClick={(e) => { e.stopPropagation(); abrir(a.id); }}><b>{tituloNaTela(a, t)}</b></button><SeloNatureza a={a} /><small>{t((a.nomeCategoria ?? '') + (a.leitura && !ehAviso ? ' · ' + nomeMedicao(a.medicao) + ' ' + valorLeitura(a.leitura) : ''))}</small></div>
                    </div>
                  </td>
                  <td><span className="meta-chips"><ChipNivel nivel={a.nivel} />{a.hvac && !ehAviso ? <span className="chip chip--esc" title={t('Climatização tem prioridade')}>{t('HVAC')}</span> : null}</span></td>
                  <td>{a.ativo}<small style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>{a.codigo + (a.predio ? ' · ' + a.predio : '')}</small></td>
                  <td>
                    <span className={'chip ' + classeSituacao(a.situacao)}>{t(SIT[a.situacao])}</span>
                    {a.escalonado && a.situacao !== 'PENDENTE' ? <> <span className="chip chip--esc"><Icone n="bell" cls="sm" />{t('Escalonado')}</span></> : null}
                    <ContadorEscalonamento a={a} />
                  </td>
                  <td className="r" style={{ whiteSpace: 'nowrap' }}><span className="num">{t(quando(a.criadoEm))}</span><small style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>{t(a.haMin < 1 ? 'agora' : 'há ' + dur(a.haMin))}</small></td>
                </tr>
              )) : (
                <tr><td colSpan={5}><div className="empty">{t(doTipo.length ? (sit === 'resolvidos' ? 'Nenhum resolvido nos últimos 30 dias.' : 'Nenhum aberto agora.') : ehAviso ? 'Nenhum aviso nos últimos 30 dias.' : 'Nenhum alerta nos últimos 30 dias.')}</div></td></tr>
              )}
            </tbody>
          </table>
        </AreaRolavel>
        <Paginador pagina={pg} paginas={paginas} exibidos={pagLinhas.length} total={linhas.length} mudar={setPagina} />
      </section>
      {selecionado ? <DetalheAlerta id={selecionado} versao={versao} aoFechar={() => abrir(null)} /> : null}
    </>
  );
}
