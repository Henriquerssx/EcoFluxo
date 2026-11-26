'use client';
// Central de alertas e avisos do gestor(a) de facilities (RF08): os registros dos últimos 30 dias,
// separados em alertas (falhas e anomalias que pedem ação) e avisos (informativos: dispositivo sem
// comunicação e avisos da gestão). Filtros por severidade, prédio e situação (aberto ou resolvido).
// A lista já vem na ordem de atendimento: Crítico, HVAC (RN03), Tier 1 (RNF02). Chega sozinha pelos
// eventos em tempo real (o painel recarrega ao receber um alerta).
import { useState, type CSSProperties } from 'react';
import type { AlertaTela, Alertas as Dados, Nivel } from '@/lib/tipos';
import { dur } from '@/lib/formato';
import { quando } from '@/lib/comunicacao';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { Cabecalho, ChipNivel, Icone, Paginador, SIT, Segmentado, iconeDaCategoria, type NomeIcone } from './ui';

const POR_PAGINA = 8;
type Tipo = 'alerta' | 'aviso';
type Situacao = 'abertos' | 'resolvidos' | 'all';
const tipoDe = (a: AlertaTela): Tipo => a.tipo ?? (a.categoria === 'comunicacao' || a.categoria === 'aviso' ? 'aviso' : 'alerta');
const aberto = (a: AlertaTela) => a.situacao !== 'RESOLVIDO';

function Resumo({ icone, rotulo, valor, detalhe, escuro }: { icone: NomeIcone; rotulo: string; valor: number | string; detalhe: string; escuro?: boolean }) {
  return (
    <section className={'card kpi central-kpi' + (escuro ? ' card--dark' : '')}>
      <div className="top-row"><span className={'rb ' + (escuro ? 'rb--dark' : 'rb--line') + ' rb--sm'} aria-hidden="true"><Icone n={icone} cls="sm" /></span><span className="lb">{rotulo}</span></div>
      <div className="big num">{valor}</div>
      <div className="cap">{detalhe}</div>
    </section>
  );
}

export function TelaAlertas({ d }: { d: Dados | null }) {
  const [tipo, setTipo] = useState<Tipo>('alerta');
  const [sev, setSev] = useState<Nivel | 'all'>('all');
  const [predio, setPredio] = useState('all');
  const [sit, setSit] = useState<Situacao>('abertos');
  const [pagina, setPagina] = useState(1);

  const todos = d?.alertas ?? [];
  const alertas = todos.filter((a) => tipoDe(a) === 'alerta'), avisos = todos.filter((a) => tipoDe(a) === 'aviso');
  const abertosA = alertas.filter(aberto), abertosV = avisos.filter(aberto);
  const predios = [...new Set(todos.map((a) => a.predio || a.local.split(' · ')[0]).filter(Boolean))].sort();
  const doTipo = tipo === 'alerta' ? alertas : avisos;
  const linhas = doTipo.filter((a) => (sev === 'all' || a.nivel === sev)
    && (predio === 'all' || (a.predio || a.local.split(' · ')[0]) === predio)
    && (sit === 'all' || (sit === 'abertos' ? aberto(a) : !aberto(a))));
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
        <Resumo icone="check" rotulo="Resolvidos" valor={d ? todos.filter((a) => !aberto(a)).length : '—'} detalhe={'Nos últimos ' + (d?.dias ?? 30) + ' dias'} />
      </div>

      <section className={'card' + (ehAviso ? ' central--avisos' : '')} aria-label={ehAviso ? 'Avisos' : 'Alertas'}>
        <div className="chead">
          <div>
            <h3>{ehAviso ? 'Avisos informativos' : 'Alertas de falha e anomalia'}</h3>
            <div className="cap">{ehAviso ? 'Dispositivos sem comunicação e avisos enviados pela gestão aos técnicos' : 'Leituras fora do limite: o técnico do prédio recebe e atende'}</div>
          </div>
        </div>
        <div className="filters central-filtros">
          <label className="fld">
            <span>Severidade</span>
            <select className="sel sel--soft" value={sev} onChange={(e) => mudar(setSev)(e.target.value as Nivel | 'all')}>
              <option value="all">Todas</option><option value="critico">Crítico</option><option value="atencao">Atenção</option>
            </select>
          </label>
          <label className="fld">
            <span>Prédio</span>
            <select className="sel sel--soft" value={predio} onChange={(e) => mudar(setPredio)(e.target.value)}>
              <option value="all">Todos os prédios</option>
              {predios.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <div className="fld">
            <span>Situação</span>
            <Segmentado chave="central-sit" valor={sit} label="Situação" opcoes={[['abertos', 'Abertos'], ['resolvidos', 'Resolvidos'], ['all', 'Todos']]} aoMudar={mudar(setSit)} />
          </div>
          <span className="cap central-conta" aria-live="polite">{linhas.length + (linhas.length === 1 ? ' registro' : ' registros')}</span>
        </div>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Ocorrência</th><th>Severidade</th><th>Ativo</th><th>Prédio</th><th>Situação</th><th className="r">Horário</th></tr></thead>
            <tbody>
              {pagLinhas.length ? pagLinhas.map((a, i) => (
                <tr key={a.id} style={{ '--r': i } as CSSProperties}>
                  <td>
                    <div className="who">
                      <span className={'av ' + (ehAviso ? 'lv-aviso' : 'lv-' + a.nivel)} title={a.nomeCategoria}><Icone n={iconeDaCategoria(a.categoria)} /></span>
                      <div><b>{a.titulo}</b><small>{(a.nomeCategoria ?? '') + (a.leitura && !ehAviso ? ' · ' + nomeMedicao(a.medicao) + ' ' + valorLeitura(a.leitura) : '')}</small></div>
                    </div>
                  </td>
                  <td>
                    <span className="meta-chips"><ChipNivel nivel={a.nivel} />{a.hvac && !ehAviso ? <span className="chip chip--esc" title="RN03: climatização tem prioridade">HVAC</span> : null}</span>
                  </td>
                  <td>{a.ativo}<small style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>{a.codigo + (a.tier1 ? ' · Tier 1' : '')}</small></td>
                  <td>{a.predio || a.local.split(' · ')[0]}</td>
                  <td>
                    <span className={'chip ' + (a.situacao === 'PENDENTE' ? 'sit--aberto' : a.situacao === 'CONFIRMADO' ? 'sit--andamento' : 'sit--resolvido')}>{SIT[a.situacao]}</span>
                    {a.escalonado ? <> <span className="chip chip--esc"><Icone n="bell" cls="sm" />Escalonado</span></> : null}
                  </td>
                  <td className="r" style={{ whiteSpace: 'nowrap' }}><span className="num">{quando(a.criadoEm)}</span><small style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>{a.haMin < 1 ? 'agora' : 'há ' + dur(a.haMin)}</small></td>
                </tr>
              )) : (
                <tr><td colSpan={6}><div className="empty">{doTipo.length ? 'Nada com esses filtros.' : ehAviso ? 'Nenhum aviso nos últimos 30 dias.' : 'Nenhum alerta nos últimos 30 dias.'}</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginador pagina={pg} paginas={paginas} exibidos={pagLinhas.length} total={linhas.length} mudar={setPagina} />
      </section>
    </>
  );
}
