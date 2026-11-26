'use client';
// Central de alertas: os alertas gravados na tabela alerts nos últimos 30 dias (só leitura nesta etapa).
// A geração por limiar, o escalonamento e o reconhecimento entram na próxima sprint.
import { useState, type CSSProperties } from 'react';
import type { Alertas as Dados, Nivel, Situacao } from '@/lib/tipos';
import { dur } from '@/lib/formato';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { Cabecalho, ChipNivel, Icone, Paginador, SIT, iconeDaCategoria } from './ui';

const POR_PAGINA = 6;

export function TelaAlertas({ d }: { d: Dados | null }) {
  const [sit, setSit] = useState<Situacao | 'all'>('all');
  const [pri, setPri] = useState<Nivel | 'all'>('all');
  const [pagina, setPagina] = useState(1);

  const todos = d?.alertas ?? [];
  const linhas = todos.filter((a) => (sit === 'all' || a.situacao === sit) && (pri === 'all' || a.nivel === pri));
  const paginas = Math.max(1, Math.ceil(linhas.length / POR_PAGINA)), pg = Math.min(pagina, paginas);
  const pagLinhas = linhas.slice((pg - 1) * POR_PAGINA, pg * POR_PAGINA);

  return (
    <>
      <Cabecalho
        titulo="Central de alertas" crumb="Alertas"
        acoes={
          <>
            <label className="sr" htmlFor="f-sit">Situação</label>
            <select className="sel" id="f-sit" value={sit} onChange={(e) => { setSit(e.target.value as Situacao | 'all'); setPagina(1); }}>
              <option value="all">Todas as situações</option>
              <option value="PENDENTE">Pendente</option>
              <option value="CONFIRMADO">Reconhecido</option>
              <option value="RESOLVIDO">Resolvido</option>
            </select>
            <label className="sr" htmlFor="f-pri">Prioridade</label>
            <select className="sel" id="f-pri" value={pri} onChange={(e) => { setPri(e.target.value as Nivel | 'all'); setPagina(1); }}>
              <option value="all">Todas as prioridades</option>
              <option value="critico">Crítico</option>
              <option value="atencao">Atenção</option>
            </select>
          </>
        }
      />
      <section className="card" aria-label="Alertas registrados">
        <div className="chead">
          <div>
            <h3>Alertas registrados <span className="cap" style={{ fontSize: 16 }}>· {todos.length}</span></h3>
            {linhas.length !== todos.length ? <div className="cap">{linhas.length} no filtro atual</div> : null}
          </div>
          <span className="cap">{'Últimos ' + (d?.dias ?? 30) + ' dias'}</span>
        </div>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Ocorrência</th><th>Prioridade</th><th>Ativo</th><th>Situação</th><th className="r">Há quanto tempo</th></tr></thead>
            <tbody>
              {pagLinhas.length ? pagLinhas.map((a, i) => (
                <tr key={a.id} style={{ '--r': i } as CSSProperties}>
                  <td>
                    <div className="who">
                      <span className={'av lv-' + a.nivel} title={a.nomeCategoria}><Icone n={iconeDaCategoria(a.categoria)} /></span>
                      <div><b>{a.titulo}</b><small>{a.local + (a.leitura ? ' · ' + nomeMedicao(a.medicao) + ' ' + valorLeitura(a.leitura) : '')}</small></div>
                    </div>
                  </td>
                  <td><ChipNivel nivel={a.nivel} /></td>
                  <td>{a.ativo}<small style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>{a.codigo + (a.tier1 ? ' · Tier 1' : '')}</small></td>
                  <td>
                    <span className="chip chip--plain">{SIT[a.situacao]}</span>
                    {a.escalonado ? <> <span className="chip chip--esc"><Icone n="bell" cls="sm" />Escalonado</span></> : null}
                  </td>
                  <td className="r num">{dur(a.haMin)}</td>
                </tr>
              )) : (
                <tr><td colSpan={5}><div className="empty">{todos.length ? 'Nenhum alerta com esses filtros.' : 'Nenhum alerta registrado.'}</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginador pagina={pg} paginas={paginas} exibidos={pagLinhas.length} total={linhas.length} mudar={setPagina} />
      </section>
    </>
  );
}
