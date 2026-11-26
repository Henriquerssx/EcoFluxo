'use client';
// Tela de Ativos: cada ativo da bancada com o estado e as leituras consolidadas dos sensores dele
// (vazão -> caixa d'água, SCT-013 -> caixa de energia, temperatura -> ar-condicionado, VL53L0X ->
// presença de pessoas). O detalhe do ar-condicionado mostra à parte a presença e a energia relacionadas.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AtivoTela, Ativos as Dados, GrupoAtivo, Nivel } from '@/lib/tipos';
import { haQuanto } from '@/lib/formato';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { Cabecalho, ChipNivel, Icone, LEITURA, Paginador, Rb, Segmentado, iconeDaMedicao, type NomeIcone } from './ui';
import { FormAviso } from './Avisos';

const POR_PAGINA = 7;
const ICONE_GRUPO: Record<GrupoAtivo, NomeIcone> = { agua: 'drop', energia: 'bolt', climatizacao: 'cpu', presenca: 'signal' };
const NOME_GRUPO: Record<GrupoAtivo, string> = { agua: 'Água', energia: 'Energia', climatizacao: 'Climatização', presenca: 'Presença' };
const ESTADOS: [Nivel | 'all', string, NomeIcone][] = [['all', 'Todos', 'grid'], ['critico', 'Crítico', 'oct'], ['atencao', 'Atenção', 'tri'], ['normal', 'Normal', 'check'], ['desconectado', 'Desconectado', 'off']];

type Filtro = GrupoAtivo | 'all';

/** Detalhe do ativo: estado, local, dispositivo e a última leitura de cada sensor consolidado nele. */
function DetalheAtivo({ a, aoFechar, avisar }: { a: AtivoTela; aoFechar: () => void; avisar: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.querySelector<HTMLElement>('.rb')?.focus(); }, [a.id]);
  return (
    <>
      <div className="scrim" onClick={aoFechar} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={'Detalhe do ativo ' + a.nome} ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div><div className="eyebrow">Detalhe do ativo</div><h3>{a.nome}</h3></div>
          <Rb icone="x" label="Fechar" cls="rb--line" onClick={aoFechar} />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <ChipNivel nivel={a.estado} />
          {a.grupo ? <span className="chip chip--plain"><Icone n={ICONE_GRUPO[a.grupo]} cls="sm" />{NOME_GRUPO[a.grupo]}</span> : null}
          {a.tier1 ? <span className="chip chip--plain">Tier 1</span> : null}
        </div>
        <dl className="tiles" style={{ margin: 0 }}>
          <div className="wide"><dt>Local</dt><dd>{[a.site, a.local, a.andar].filter(Boolean).join(' · ') || '—'}</dd></div>
          <div><dt>Código</dt><dd className="num">{a.codigo}</dd></div>
          <div><dt>Dispositivo</dt><dd>{a.dispositivo ?? '—'}</dd></div>
          <div><dt>Última comunicação</dt><dd>{haQuanto(a.ultimaComunicacao)}</dd></div>
          <div><dt>Alertas abertos</dt><dd>{a.alertasAbertos}</dd></div>
        </dl>
        <div>
          <h4 style={{ margin: '0 0 12px', fontWeight: 500 }}>Leituras dos sensores</h4>
          {a.medicoes.length ? (
            <ul className="plist">
              {a.medicoes.map((m) => (
                <li key={m.medicao}>
                  <span className={'av' + (m.status === 'STATUS_SENSOR_FAULT' ? ' lv-atencao' : '')}><Icone n={iconeDaMedicao(m.medicao)} /></span>
                  <div className="t">
                    <b>{nomeMedicao(m.medicao) + ': ' + valorLeitura(m)}</b>
                    <small>{m.sensor + ' · ' + haQuanto(m.em) + (m.status === 'STATUS_SENSOR_FAULT' ? ' · ' + LEITURA[m.status].t : '')}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty" style={{ padding: '18px 8px' }}>Nenhuma leitura deste ativo ainda.</div>
          )}
        </div>
        {a.relacionadas.length ? (
          <div>
            <h4 style={{ margin: '0 0 4px', fontWeight: 500 }}>Relacionados</h4>
            <p className="cap" style={{ margin: '0 0 12px' }}>Presença de pessoas e consumo de energia do mesmo ambiente, lidos nos ativos de origem.</p>
            <ul className="plist">
              {a.relacionadas.map((m) => (
                <li key={m.medicao}>
                  <span className="av"><Icone n={iconeDaMedicao(m.medicao)} /></span>
                  <div className="t">
                    <b>{nomeMedicao(m.medicao) + ': ' + valorLeitura(m)}</b>
                    <small>{m.ativo + ' · ' + m.sensor + ' · ' + haQuanto(m.em)}</small>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div style={{ marginTop: 'auto', display: 'flex', gap: 10 }}>
          <button className="btn btn--cta" style={{ flex: 1 }} onClick={avisar}><Icone n="megafone" cls="sm" />Avisar técnicos</button>
          <button className="btn btn--soft" onClick={aoFechar}>Fechar</button>
        </div>
      </aside>
    </>
  );
}

export function TelaAtivos({ d, aviso, aoMudar }: { d: Dados | null; aviso: (m: string) => void; aoMudar: () => void }) {
  const [grupo, setGrupo] = useState<Filtro>('all');
  const [estado, setEstado] = useState<Nivel | 'all'>('all');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [aberto, setAberto] = useState<string | null>(null);
  // Formulário de aviso para os técnicos: null fechado; '' sem ativo escolhido; id do ativo.
  const [avisoDe, setAvisoDe] = useState<string | null>(null);

  // Esc fecha o detalhe.
  useEffect(() => {
    if (!aberto || avisoDe !== null) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(null); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [aberto, avisoDe]);

  const todos = d?.ativos ?? [];
  const q = busca.trim().toLowerCase();
  const base = todos.filter((a) => (grupo === 'all' || a.grupo === grupo) && (!q || (a.nome + ' ' + a.codigo + ' ' + a.tipo).toLowerCase().includes(q)));
  const linhas = base.filter((a) => estado === 'all' || a.estado === estado);
  const paginas = Math.max(1, Math.ceil(linhas.length / POR_PAGINA)), pg = Math.min(pagina, paginas);
  const pagLinhas = linhas.slice((pg - 1) * POR_PAGINA, pg * POR_PAGINA);
  const sujo = !!q || estado !== 'all' || grupo !== 'all';
  const ativo = aberto ? todos.find((a) => a.id === aberto) ?? null : null;
  const limpar = () => { setGrupo('all'); setEstado('all'); setBusca(''); setPagina(1); };

  return (
    <>
      <Cabecalho
        titulo="Ativos" crumb="Ativos"
        eyebrow={'Equipamentos da bancada · ' + todos.length + ' monitorado' + (todos.length === 1 ? '' : 's')}
        acoes={
          <>
            <Segmentado
              chave="ativos-grupo" valor={grupo} label="Tipo de ativo"
              opcoes={[['all', 'Todos'], ['agua', 'Água'], ['energia', 'Energia'], ['climatizacao', 'Climatização'], ['presenca', 'Presença']]}
              aoMudar={(v) => { setGrupo(v); setPagina(1); }}
            />
            {sujo ? <button className="btn btn--white" onClick={limpar}><Icone n="x" cls="sm" />Limpar filtros</button> : null}
            <button className="btn btn--outline" onClick={() => setAvisoDe('')} disabled={!todos.length}><Icone n="megafone" cls="sm" />Avisar técnicos</button>
          </>
        }
      />
      <section className="card" id="assets-card" aria-label="Lista de ativos">
        <div className="filters">
          <div className="fld" style={{ flex: 1, minWidth: 220 }}>
            <span>Buscar por nome ou código</span>
            <input className="inp" id="a-q" type="search" placeholder="Ex.: caixa d'água, HVAC-01, presença" value={busca} autoComplete="off" onChange={(e) => { setBusca(e.target.value); setPagina(1); }} />
          </div>
        </div>
        <div className="stchips" role="group" aria-label="Filtrar por estado">
          {ESTADOS.map(([k, t, ic]) => (
            <button key={k} className="stchip" aria-pressed={estado === k} onClick={() => { setEstado(k); setPagina(1); }}>
              <Icone n={ic} />{t}<span className="n">{base.filter((a) => k === 'all' || a.estado === k).length}</span>
            </button>
          ))}
        </div>
        <div className="cap" style={{ margin: '14px 2px 2px' }} aria-live="polite">
          <b style={{ color: 'var(--ink)', fontWeight: 500 }}>{linhas.length + ' ativo' + (linhas.length === 1 ? '' : 's') + ' encontrado' + (linhas.length === 1 ? '' : 's')}</b>
        </div>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Equipamento</th><th>Local</th><th className="r">Última leitura</th><th>Estado</th><th>Atualizado</th></tr></thead>
            <tbody>
              {pagLinhas.length ? pagLinhas.map((a, i) => (
                <tr
                  key={a.id} className="click" style={{ '--r': i } as CSSProperties} role="button" tabIndex={0}
                  aria-label={'Abrir detalhe de ' + a.nome}
                  onClick={() => setAberto(a.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setAberto(a.id); } }}
                >
                  <td>
                    <div className="who">
                      <span className="av"><Icone n={a.grupo ? ICONE_GRUPO[a.grupo] : 'gauge'} /></span>
                      <div><b>{a.nome}</b><small>{a.codigo + ' · ' + (a.grupo ? NOME_GRUPO[a.grupo] : a.tipo) + (a.tier1 ? ' · Tier 1' : '') + ' · ' + a.medicoes.length + ' medições'}</small></div>
                    </div>
                  </td>
                  <td>{[a.site, a.local].filter(Boolean).join(' · ')}</td>
                  <td className="r num">{a.principal ? nomeMedicao(a.principal.medicao) + ' ' + valorLeitura(a.principal) : 'Sem dado'}</td>
                  <td><ChipNivel nivel={a.estado} /></td>
                  <td className="cap">{haQuanto(a.ultimaComunicacao)}</td>
                </tr>
              )) : (
                <tr><td colSpan={5}><div className="empty">{todos.length ? 'Nenhum ativo corresponde aos filtros. Use “Limpar filtros” para ver todos.' : 'Nenhum ativo cadastrado.'}</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginador pagina={pg} paginas={paginas} exibidos={pagLinhas.length} total={linhas.length} mudar={setPagina} />
      </section>
      {ativo && avisoDe === null ? <DetalheAtivo a={ativo} aoFechar={() => setAberto(null)} avisar={() => setAvisoDe(ativo.id)} /> : null}
      {avisoDe !== null ? (
        <FormAviso ativos={todos} ativoInicial={avisoDe || undefined} aoFechar={() => setAvisoDe(null)} aoEnviar={(m) => { aviso(m); setAberto(null); aoMudar(); }} />
      ) : null}
    </>
  );
}
