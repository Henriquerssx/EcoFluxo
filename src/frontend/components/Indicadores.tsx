'use client';
// Visão do Consultor(a) de sustentabilidade ESG (RF01): indicadores de consumo de energia e água e a
// exportação em CSV. Os dados vêm de /api/indicadores (consumo hora a hora das últimas 48 h).
import { useMemo, useState, type CSSProperties } from 'react';
import type { Consumo, Indicadores } from '@/lib/tipos';
import { casas, fAuto, fDec, pad2 } from '@/lib/formato';
import { statusConsumo } from '@/lib/luna';
import { motivoSemConsumo, situacaoDispositivos } from '@/lib/comunicacao';
import { AvisoDispositivo } from './VisaoGeral';
import { Contador, GraficoConsumo, unidadeAgua, unidadeEnergia } from './Graficos';
import { Cabecalho, Icone, Rb, Segmentado, type NomeIcone } from './ui';

function Kpi({ dark, icone, lb, val, unit, cls, sic, stx }: { dark?: boolean; icone: NomeIcone; lb: React.ReactNode; val: React.ReactNode; unit: string; cls: string; sic: NomeIcone; stx: string }) {
  return (
    <section className={'card kpi' + (dark ? ' card--dark' : '')}>
      <div className="top-row">
        <span className={'rb ' + (dark ? 'rb--dark' : 'rb--line') + ' rb--sm'} aria-hidden="true"><Icone n={icone} cls="sm" /></span>
        <span className="lb">{lb}</span>
      </div>
      <div className="big num">{val}{unit ? <small>{unit}</small> : null}</div>
      <div className={'kst ' + cls}><Icone n={sic} />{stx}</div>
    </section>
  );
}

/** Total na unidade da bancada: Wh/L enquanto o total for menor que 1 kWh/1 m³. */
const emUnidade = (c: Consumo | null, tipo: 'energia' | 'agua') => {
  if (!c) return { v: 0, un: tipo === 'energia' ? 'kWh' : 'm³' };
  const pequeno = c.total < 1;
  return { v: pequeno ? c.total * 1000 : c.total, un: tipo === 'energia' ? (pequeno ? 'Wh' : 'kWh') : (pequeno ? 'L' : 'm³') };
};

export function TelaIndicadores({ d, edificio, gatilho, irExportar, perguntar }: { d: Indicadores | null; edificio: string; gatilho: number; irExportar: () => void; perguntar: (q: string) => void }) {
  const [tabE, setTabE] = useState(false);
  const [tabA, setTabA] = useState(false);
  const en = d?.energia ?? null, wa = d?.agua ?? null;
  const e = emUnidade(en, 'energia'), a = emUnidade(wa, 'agua');
  const me = motivoSemConsumo(d?.diagnostico?.energia, 'energia'), ma = motivoSemConsumo(d?.diagnostico?.agua, 'água');
  const falhaE = !en && !!d?.diagnostico?.energia.falhas, falhaA = !wa && !!d?.diagnostico?.agua.falhas;
  const se = en ? statusConsumo(en, 'energia') : (['warn', falhaE ? 'tri' : 'info', me.curto] as const);
  const sa = wa ? statusConsumo(wa, 'água') : (['warn', falhaA ? 'tri' : 'info', ma.curto] as const);
  const sit = situacaoDispositivos(d?.dispositivos);
  const l = d?.leituras24h, pctValidas = l && l.total ? (l.validas / l.total) * 100 : null;
  const picoUn = en ? unidadeEnergia(en) : 'kWh';

  return (
    <>
      <Cabecalho
        titulo="Indicadores de consumo" crumb={'Indicadores · ' + edificio}
        acoes={<button className="btn btn--cta" onClick={irExportar}><Icone n="download" cls="sm" />Exportar CSV</button>}
      />
      {sit.todosDesligados ? <AvisoDispositivo ultimoContato={sit.ultimoContato} /> : null}
      <div className="grid g4">
        <Kpi dark icone="bolt" lb={<>Energia nas<br />últimas 24 h</>} val={en ? <Contador valor={e.v} dec={casas(e.v)} texto={fAuto(e.v)} gatilho={gatilho} /> : '—'} unit={en ? e.un : ''} cls={se[0]} sic={se[1]} stx={se[2]} />
        <Kpi icone="drop" lb={<>Água nas<br />últimas 24 h</>} val={wa ? <Contador valor={a.v} dec={casas(a.v)} texto={fAuto(a.v)} gatilho={gatilho} /> : '—'} unit={wa ? a.un : ''} cls={sa[0]} sic={sa[1]} stx={sa[2]} />
        <Kpi
          icone="wave" lb={<>Pico de energia<br />por hora</>}
          val={en ? fAuto(en.pico.valor * (picoUn === 'Wh' ? 1000 : 1)) : '—'} unit={en ? picoUn : ''}
          cls={en ? 'ok' : 'warn'} sic={en ? 'clock' : falhaE ? 'tri' : 'info'} stx={en ? 'às ' + en.pico.rotulo : me.curto}
        />
        <Kpi
          icone="leaf" lb={<>Leituras válidas<br />nas últimas 24 h</>}
          val={pctValidas === null ? '—' : fDec(pctValidas, 1)} unit={pctValidas === null ? '' : '%'}
          cls={l?.falhas ? 'warn' : 'ok'} sic={pctValidas === null ? 'info' : l?.falhas ? 'tri' : 'check'}
          stx={pctValidas === null ? 'Aguardando leituras' : (l?.falhas ?? 0) + ' leitura' + (l?.falhas === 1 ? '' : 's') + ' com falha, fora dos totais'}
        />
      </div>

      <div className="grid g2">
        <section className="card" aria-label="Energia por hora">
          <div className="chead" style={{ marginBottom: 6 }}>
            <div><h3>Energia por hora</h3><div className="cap">{(en ? unidadeEnergia(en) : 'kWh') + ' · últimas 24 h × 24 h anteriores'}</div></div>
            <Segmentado chave="tbl-e" valor={tabE ? '1' : '0'} label="Forma de exibição" opcoes={[['0', 'Gráfico'], ['1', 'Tabela']]} aoMudar={(v) => setTabE(v === '1')} />
          </div>
          {en ? (
            <>
              {tabE ? null : <div className="lgl"><span><i />Últimas 24 h</span><span><i className="prev" />24 h anteriores</span></div>}
              <GraficoConsumo c={en} tipo="energia" tabela={tabE} />
            </>
          ) : <div className={'empty' + (falhaE ? ' empty--falha' : '')}>{falhaE ? <Icone n="tri" cls="sm" /> : null}{me.longo}</div>}
        </section>
        <section className="card" aria-label="Água por hora">
          <div className="chead" style={{ marginBottom: 6 }}>
            <div><h3>Água por hora</h3><div className="cap">{(wa ? unidadeAgua(wa) : 'm³') + ' · últimas 24 h × 24 h anteriores'}</div></div>
            <Segmentado chave="tbl-a" valor={tabA ? '1' : '0'} label="Forma de exibição" opcoes={[['0', 'Gráfico'], ['1', 'Tabela']]} aoMudar={(v) => setTabA(v === '1')} />
          </div>
          {wa ? (
            <>
              {tabA ? null : <div className="lgl"><span><i style={{ borderColor: 'var(--aqua)' }} />Últimas 24 h</span><span><i className="prev" />24 h anteriores</span></div>}
              <GraficoConsumo c={wa} tipo="agua" tabela={tabA} />
            </>
          ) : <div className={'empty' + (falhaA ? ' empty--falha' : '')}>{falhaA ? <Icone n="tri" cls="sm" /> : null}{ma.longo}</div>}
        </section>
      </div>

    </>
  );
}

/* ===== Exportar dados ===== */
type Periodo = '24' | '48';

interface Linha { inicio: Date; energia: number | null; agua: number | null }

/** Linhas hora a hora. Intervalos alinhados ao relógio: o último começa na hora cheia atual. */
function linhas(d: Indicadores, periodo: Periodo): Linha[] {
  const n = (d.energia ?? d.agua)?.porHora.length ?? 0;
  if (!n) return [];
  const agora = new Date(d.atualizadoEm || Date.now()).getTime();
  const horaAtual = Math.floor(agora / 3600000) * 3600000;
  const r: Linha[] = [];
  if (periodo === '48') {
    for (let i = 0; i < n; i++) r.push({ inicio: new Date(horaAtual - (2 * n - 1 - i) * 3600000), energia: d.energia?.porHora[i]?.anterior ?? null, agua: d.agua?.porHora[i]?.anterior ?? null });
  }
  for (let i = 0; i < n; i++) r.push({ inicio: new Date(horaAtual - (n - 1 - i) * 3600000), energia: d.energia?.porHora[i]?.valor ?? null, agua: d.agua?.porHora[i]?.valor ?? null });
  return r;
}
const dataHora = (d: Date) => pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':00';
const num = (v: number | null, dec: number) => (v === null ? '' : v.toFixed(dec).replace('.', ','));

export function TelaExportar({ d, edificio, voltar, aviso }: { d: Indicadores | null; edificio: string; voltar: () => void; aviso: (m: string) => void }) {
  const [periodo, setPeriodo] = useState<Periodo>('24');
  const [energia, setEnergia] = useState(true);
  const [agua, setAgua] = useState(true);
  const [arquivo, setArquivo] = useState<{ nome: string; csv: string; n: number } | null>(null);

  const rows = useMemo(() => (d ? linhas(d, periodo) : []), [d, periodo]);
  const erro = !energia && !agua ? 'Selecione ao menos um indicador para exportar.' : !rows.length ? 'Ainda não há leituras de consumo para exportar.' : '';
  const cols: [string, (l: Linha) => string][] = [['Data e hora (início)', (l) => dataHora(l.inicio)], ['Edifício', () => edificio]];
  if (energia) cols.push(['Energia (kWh)', (l) => num(l.energia, 4)]);
  if (agua) cols.push(['Água (m³)', (l) => num(l.agua, 4)]);

  const gerar = () => {
    if (erro) return;
    const csv = [cols.map((c) => c[0]).join(';')].concat(rows.map((l) => cols.map((c) => c[1](l).replace(/;/g, ',')).join(';'))).join('\n');
    const hoje = new Date();
    const nome = 'ecofluxo_consumo_' + periodo + 'h_' + hoje.getFullYear() + '-' + pad2(hoje.getMonth() + 1) + '-' + pad2(hoje.getDate()) + '.csv';
    setArquivo({ nome, csv, n: rows.length });
    try {
      const u = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
    } catch { /* sem download: o arquivo fica para copiar */ }
    aviso('Arquivo gerado: ' + rows.length + ' registros. Use “Copiar CSV” se o download não iniciar.');
  };
  const copiar = () => {
    if (!arquivo) return;
    navigator.clipboard?.writeText(arquivo.csv).then(() => aviso('CSV copiado para a área de transferência.'), () => aviso('O navegador bloqueou a cópia. Selecione o texto manualmente.'));
  };

  const prev = rows.slice(-6).reverse();
  return (
    <>
      <Cabecalho titulo="Exportar dados" crumb={'Exportar dados · ' + edificio} acoes={<button className="btn btn--white" onClick={voltar}><Icone n="arrowL" cls="sm" />Voltar aos indicadores</button>} />
      <div className="grid" id="exp-grid" style={{ gridTemplateColumns: 'minmax(0,400px) minmax(0,1fr)' }}>
        <section className="card" aria-label="Filtros da exportação" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3>Filtros do arquivo</h3>
          <ol className="steps">
            <li><span className="no">01</span><div><h4>Edifício</h4>
              <label className="sr" htmlFor="exp-ed">Edifício</label>
              <select className="sel sel--soft" id="exp-ed" value={edificio} disabled><option>{edificio}</option></select>
            </div></li>
            <li><span className="no">02</span><div><h4>Período</h4>
              <Segmentado chave="exp-per" valor={periodo} label="Período" opcoes={[['24', 'Últimas 24 h'], ['48', 'Últimas 48 h']]} aoMudar={(v) => { setPeriodo(v); setArquivo(null); }} />
            </div></li>
            <li><span className="no">03</span><div><h4>Indicadores</h4>
              <div className="toggles">
                <label className="tog"><input type="checkbox" checked={energia} onChange={(e) => { setEnergia(e.target.checked); setArquivo(null); }} /><span className="k"><Icone n="check" /></span>Energia (kWh)</label>
                <label className="tog"><input type="checkbox" checked={agua} onChange={(e) => { setAgua(e.target.checked); setArquivo(null); }} /><span className="k"><Icone n="check" /></span>Água (m³)</label>
              </div>
            </div></li>
          </ol>
          {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
          <button className="btn btn--cta" style={{ marginTop: 'auto', width: '100%' }} disabled={!!erro} onClick={gerar}><Icone n="download" cls="sm" />Exportar dados</button>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <section className="card" aria-label="Pré-visualização">
            <div className="chead">
              <div><h3>Pré-visualização</h3><div className="cap">{erro ? 'Ajuste os filtros para gerar' : rows.length + ' registros hora a hora · ' + cols.length + ' colunas · CSV separado por ponto e vírgula, em UTF-8'}</div></div>
              <span className="pill pill--soft">04</span>
            </div>
            <div className="tw">
              <table className="tbl">
                <thead><tr>{cols.map(([t], i) => <th key={t} className={i > 1 ? 'r' : ''}>{t}</th>)}</tr></thead>
                <tbody>
                  {prev.length && !erro ? prev.map((l, i) => (
                    <tr key={l.inicio.getTime()} style={{ '--r': i } as CSSProperties}>
                      {cols.map(([t, f], j) => <td key={t} className={j > 1 ? 'r num' : ''}>{f(l) || '—'}</td>)}
                    </tr>
                  )) : <tr><td colSpan={cols.length}><div className="empty">Sem registros para exibir.</div></td></tr>}
                </tbody>
              </table>
            </div>
            {prev.length && !erro ? <div className="foot" style={{ marginTop: 8 }}>Mostrando as 6 horas mais recentes; o arquivo traz todas.</div> : null}
          </section>
          {arquivo ? (
            <section className="card card--dark" aria-label="Arquivo gerado" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <span className="rb rb--dark" aria-hidden="true"><Icone n="doc" cls="sm" /></span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Rb icone="copy" label="Copiar CSV" cls="rb--light" onClick={copiar} />
                  <Rb icone="download" label="Baixar novamente" cls="rb--light" onClick={gerar} />
                </div>
              </div>
              <span className="tag tag--dark" style={{ alignSelf: 'flex-start' }}>Arquivo gerado · {arquivo.n} registros</span>
              <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: '-.02em', wordBreak: 'break-all' }}>{arquivo.nome}</div>
              <pre className="csv" aria-label="Início do arquivo CSV">{arquivo.csv.split('\n').slice(0, 4).join('\n')}</pre>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
