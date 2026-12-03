'use client';
// Indicadores de consumo de energia e água e a exportação em Excel (.xlsx) ou CSV (RF10 a RF13), tela
// do consultor(a) de sustentabilidade ESG. Os dados vêm de /api/indicadores (consumo hora a
// hora das últimas 48 h, sem dados operacionais). Horários em BRT.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Comparacao, ConsolidadoAgua, Consumo, Fechamentos, Indicadores } from '@/lib/tipos';
import { casas, dataArquivo, fAuto, fDec } from '@/lib/formato';
import { baixarCsv, montarCsv } from '@/lib/csv';
import { buscarComparacao, buscarConsolidadoAgua, buscarFechamentos } from '@/lib/api';
import { abaAguaMedicoes, abaAguaSensores, abaDiaria, abaFechamentos, abaHoraria, metodologiaAgua, abaIndicadores, abaMetodologia, abaRastreabilidade, linhasCsv } from '@/lib/esg';
import { baixarArquivo, montarXlsx, TIPO_XLSX, type Aba, type Valor } from '@/lib/xlsx';
import type { PeriodoEsg } from './Comparar';
import { statusConsumo } from '@/lib/luna';
import { motivoSemConsumo } from '@/lib/comunicacao';
import { AvisoDispositivo } from './VisaoGeral';
import { FechamentoOntem } from './Fechamento';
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

export function TelaIndicadores({ d, edificio, gatilho, irExportar }: { d: Indicadores | null; edificio: string; gatilho: number; irExportar: () => void }) {
  const [tabE, setTabE] = useState(false);
  const [tabA, setTabA] = useState(false);
  const en = d?.energia ?? null, wa = d?.agua ?? null;
  const e = emUnidade(en, 'energia'), a = emUnidade(wa, 'agua');
  const me = motivoSemConsumo(d?.diagnostico?.energia, 'energia'), ma = motivoSemConsumo(d?.diagnostico?.agua, 'água');
  const falhaE = !en && !!d?.diagnostico?.energia.falhas, falhaA = !wa && !!d?.diagnostico?.agua.falhas;
  const se = en ? statusConsumo(en, 'energia') : (['warn', falhaE ? 'tri' : 'info', me.curto] as const);
  const sa = wa ? statusConsumo(wa, 'água') : (['warn', falhaA ? 'tri' : 'info', ma.curto] as const);
  const cx = d?.conexao;
  const todosDesligados = !!cx && cx.total > 0 && cx.conectados === 0;
  const l = d?.leituras24h, pctValidas = l && l.total ? (l.validas / l.total) * 100 : null;
  const picoUn = en ? unidadeEnergia(en) : 'kWh';
  // Carga fora do horário comercial (19h às 7h): o desperdício mais fácil de atacar (carga base).
  const fora = (() => {
    if (!en || !(en.total > 0)) return null;
    const h = (r: string) => parseInt(r, 10);
    const kwh = en.porHora.filter((p) => { const x = h(p.rotulo); return Number.isFinite(x) && (x < 7 || x >= 19); }).reduce((a, p) => a + p.valor, 0);
    return { pct: (kwh / en.total) * 100, kwh };
  })();

  return (
    <>
      <Cabecalho
        titulo="Indicadores de consumo" crumb={'Indicadores · ' + edificio}
        acoes={<button className="btn btn--cta" onClick={irExportar}><Icone n="download" cls="sm" />Exportar dados</button>}
      />
      {todosDesligados ? <AvisoDispositivo ultimoContato={cx?.ultimoContato ?? null} /> : null}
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

      <FechamentoOntem perfil="consultor" />

      {fora ? (
        <section className={'esg-dest esg-dest--um' + (fora.pct > 40 ? ' esg-dest--warn' : '')} aria-label="Energia fora do horário comercial">
          <div className={'esg-dest-it' + (fora.pct > 40 ? ' esg-dest-it--warn' : ' esg-dest-it--ok')}>
            <span className="esg-dest-ic" aria-hidden="true"><Icone n="clock" cls="sm" /></span>
            <div><small>Energia fora do horário comercial (19h às 7h) · últimas 24 h</small>
              <b className="num">{fDec(fora.pct, 0) + '%'}</b>
              <span>{fAuto(fora.kwh * (picoUn === 'Wh' ? 1000 : 1)) + ' ' + picoUn + (fora.pct > 40 ? ' · carga alta com o prédio vazio: verificar equipamentos ligados à noite' : ' · carga noturna dentro do esperado')}</span></div>
          </div>
        </section>
      ) : null}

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
type Conjunto = 'indicadores' | 'diario' | 'fechamentos' | 'agua' | 'aguaMedicoes' | 'rastreabilidade' | 'horario';
type Formato = 'xlsx' | 'csv';
const CONJUNTOS: [Conjunto, string, string][] = [
  ['indicadores', 'Indicadores ESG por edifício', 'EUI, WUI, por ocupante, qualidade e índice ponderado'],
  ['diario', 'Consumo diário', 'Energia e água de cada dia, por edifício'],
  ['fechamentos', 'Fechamentos diários (D-1)', 'Totais fechados à meia-noite: consumo, emissões, custo e medição completa'],
  ['agua', 'Água por sensor', 'Invasivo (YF-S201) ou ultrassônico (TUF-2000M): volume, vazão e qualidade do sinal'],
  ['aguaMedicoes', 'Água por medição', 'Mínimo, média e máximo de cada medição, na unidade publicada e em L/min'],
  ['rastreabilidade', 'Rastreabilidade', 'Ativo, dispositivo, sensor e última leitura'],
  ['horario', 'Consumo por hora', 'Últimas 24 h ou 48 h, hora a hora'],
];

export function TelaExportar({ d, edificio, voltar, aviso, versao = 0 }: { d: Indicadores | null; edificio: string; voltar: () => void; aviso: (m: string) => void; versao?: number }) {
  const [formato, setFormato] = useState<Formato>('xlsx');
  const [sel, setSel] = useState<Set<Conjunto>>(new Set(['indicadores', 'diario', 'rastreabilidade']));
  const [periodo, setPeriodo] = useState<PeriodoEsg>('30');
  const [horas, setHoras] = useState<'24' | '48'>('48');
  const [cmp, setCmp] = useState<Comparacao | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [arquivo, setArquivo] = useState<{ nome: string; csv: string | null; n: number; abas: number } | null>(null);
  const precisaCmp = sel.has('indicadores') || sel.has('diario') || sel.has('rastreabilidade');
  const [fech, setFech] = useState<Fechamentos | null>(null);
  const [carregandoFech, setCarregandoFech] = useState(false);
  const precisaFech = sel.has('fechamentos');
  const [agua, setAgua] = useState<ConsolidadoAgua | null>(null);
  const fechPeriodo = useRef<string | null>(null), aguaPeriodo = useRef<string | null>(null);   // período dos dados na tela
  const [carregandoAgua, setCarregandoAgua] = useState(false);
  const precisaAgua = sel.has('agua') || sel.has('aguaMedicoes');

  useEffect(() => {
    if (!precisaCmp) return;
    let vivo = true;
    setCarregando(true);
    setCmp(null);   // o arquivo só sai com os dados do período escolhido
    void buscarComparacao(periodo).then((r) => { if (vivo) { setCmp(r && r.metodologia ? r : null); setCarregando(false); } });
    return () => { vivo = false; };
  }, [periodo, precisaCmp, versao]);

  useEffect(() => {
    if (!precisaFech) return;
    let vivo = true;
    setCarregandoFech(true);
    // Leitura nova (versao) só atualiza: os dados do mesmo período ficam na tela até a resposta chegar.
    if (fechPeriodo.current !== periodo) setFech(null);
    fechPeriodo.current = periodo;
    void buscarFechamentos(Number(periodo)).then((r) => { if (vivo) { setFech((f) => (r?.fechamentos ? r : f)); setCarregandoFech(false); } });
    return () => { vivo = false; };
  }, [periodo, precisaFech, versao]);

  useEffect(() => {
    if (!precisaAgua) return;
    let vivo = true;
    setCarregandoAgua(true);
    if (aguaPeriodo.current !== periodo) setAgua(null);
    aguaPeriodo.current = periodo;
    void buscarConsolidadoAgua(Number(periodo)).then((r) => { if (vivo) { setAgua((a) => (r?.grupos ? r : a)); setCarregandoAgua(false); } });
    return () => { vivo = false; };
  }, [periodo, precisaAgua, versao]);

  const abas = useMemo(() => {
    const r: Aba[] = [];
    if (cmp && sel.has('indicadores')) r.push(abaIndicadores(cmp, cmp.edificios));
    if (cmp && sel.has('diario')) r.push(abaDiaria(cmp, cmp.edificios));
    if (fech && sel.has('fechamentos')) r.push(abaFechamentos(fech));
    if (agua && sel.has('agua')) r.push(abaAguaSensores(agua));
    if (agua && sel.has('aguaMedicoes')) r.push(abaAguaMedicoes(agua));
    if (cmp && sel.has('rastreabilidade')) r.push(abaRastreabilidade(cmp.edificios));
    if (d && sel.has('horario')) r.push(abaHoraria(d, horas === '48' ? 48 : 24, edificio));
    return r;
  }, [cmp, fech, agua, d, sel, horas, edificio]);
  const registros = abas.reduce((a, b) => a + b.linhas.length, 0);
  const erro = !sel.size ? 'Selecione ao menos um conjunto de dados.'
    : formato === 'csv' && sel.size > 1 ? 'O CSV traz um conjunto por arquivo. Deixe só um marcado ou use o Excel (uma aba por conjunto).'
    : carregando && precisaCmp && !cmp ? 'Calculando os indicadores do período…'
    : precisaCmp && !cmp ? 'Não foi possível carregar os indicadores agora. Tente “Atualizar agora”.'
    : carregandoFech && precisaFech && !fech ? 'Carregando os fechamentos diários…'
    : precisaFech && !fech ? 'Não foi possível carregar os fechamentos agora. Tente “Atualizar agora”.'
    : carregandoAgua && precisaAgua && !agua ? 'Consolidando as leituras de água…'
    : precisaAgua && !agua ? 'Não foi possível consolidar as leituras de água agora. Tente “Atualizar agora”.'
    : !registros ? 'Ainda não há leituras para exportar.' : '';
  const mudar = (fn: () => void) => { fn(); setArquivo(null); };
  const alternar = (c: Conjunto) => mudar(() => setSel((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; }));

  const gerar = () => {
    if (erro) return;
    const sufixo = (precisaCmp || precisaFech || precisaAgua ? periodo + 'd' : horas + 'h') + '_' + dataArquivo();
    if (formato === 'xlsx') {
      const nome = 'ecofluxo_esg_' + sufixo + '.xlsx';
      const ok = baixarArquivo(montarXlsx([...abas, abaMetodologia(precisaCmp ? cmp : null, precisaAgua ? metodologiaAgua : [])]) as BlobPart, TIPO_XLSX, nome);
      setArquivo({ nome, csv: null, n: registros, abas: abas.length + 1 });
      aviso(ok ? 'Planilha gerada: ' + registros + ' registros em ' + (abas.length + 1) + ' abas (com a metodologia).' : 'O navegador bloqueou o download. Tente em outro navegador.');
      return;
    }
    // RFC 4180 (aspas quando preciso, CRLF), UTF-8 com BOM e proteção contra fórmulas (lib/csv.ts).
    const a = abas[0];
    const csv = montarCsv(linhasCsv(a));
    const nome = 'ecofluxo_' + a.nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '_') + '_' + sufixo + '.csv';
    setArquivo({ nome, csv, n: a.linhas.length, abas: 1 });
    baixarCsv(csv, nome); // sem download, o arquivo fica para copiar
    aviso('Arquivo gerado: ' + a.linhas.length + ' registros. Use “Copiar CSV” se o download não iniciar.');
  };
  const copiar = () => {
    if (!arquivo?.csv) return;
    navigator.clipboard?.writeText(arquivo.csv).then(() => aviso('CSV copiado para a área de transferência.'), () => aviso('O navegador bloqueou a cópia. Selecione o texto manualmente.'));
  };

  const previa = abas[0];
  const linhasPrevia = previa ? previa.linhas.slice(0, 6) : [];
  const colsPrevia = previa ? previa.colunas.slice(0, 7) : [];
  const celulaPrevia = (v: Valor) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'number' ? v.toLocaleString('pt-BR', { maximumFractionDigits: 6 }) : v);
  const eds = cmp?.edificios ?? [];
  const meta = cmp?.metodologia.metaQualidade ?? 0.95;
  return (
    <>
      <Cabecalho titulo="Exportar dados" crumb={'Exportar dados · ' + edificio} acoes={<button className="btn btn--white" onClick={voltar}><Icone n="arrowL" cls="sm" />Voltar aos indicadores</button>} />
      <div className="grid" id="exp-grid" style={{ gridTemplateColumns: 'minmax(0,420px) minmax(0,1fr)' }}>
        <section className="card" aria-label="Opções da exportação" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3>Montar o arquivo</h3>
          <ol className="steps">
            <li><span className="no">01</span><div><h4>Formato</h4>
              <Segmentado chave="exp-fmt" valor={formato} label="Formato do arquivo" opcoes={[['xlsx', 'Excel (.xlsx)'], ['csv', 'CSV']]} aoMudar={(v) => mudar(() => setFormato(v))} />
              <div className="cap" style={{ marginTop: 6 }}>{formato === 'xlsx' ? 'Uma aba por conjunto, números como número e a aba Metodologia.' : 'Um conjunto por arquivo, UTF-8, separado por ponto e vírgula.'}</div>
            </div></li>
            <li><span className="no">02</span><div><h4>Conjuntos de dados</h4>
              <div className="toggles" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                {CONJUNTOS.map(([c, t, sub]) => (
                  <label className="tog" key={c} style={{ height: 'auto', minHeight: 40, padding: '6px 14px 6px 8px' }}>
                    <input type="checkbox" checked={sel.has(c)} onChange={() => alternar(c)} />
                    <span className="k"><Icone n="check" /></span>
                    <span>{t}<br /><small style={{ opacity: 0.75, fontWeight: 400 }}>{sub}</small></span>
                  </label>
                ))}
              </div>
            </div></li>
            <li><span className="no">03</span><div><h4>Período</h4>
              {precisaCmp || precisaFech || precisaAgua ? (
                <>
                  <label className="sr" htmlFor="exp-per">Período dos indicadores</label>
                  <select className="sel sel--soft" id="exp-per" value={periodo} onChange={(e) => mudar(() => setPeriodo(e.target.value as PeriodoEsg))}>
                    <option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option>
                  </select>
                </>
              ) : null}
              {sel.has('horario') ? (
                <div style={{ marginTop: precisaCmp || precisaFech || precisaAgua ? 10 : 0 }}>
                  <Segmentado chave="exp-per-h" valor={horas} label="Período do consumo por hora" opcoes={[['24', 'Últimas 24 h'], ['48', 'Últimas 48 h']]} aoMudar={(v) => mudar(() => setHoras(v))} />
                </div>
              ) : null}
            </div></li>
          </ol>
          {erro ? <div className="err" role="alert"><Icone n={carregando || carregandoFech || carregandoAgua ? 'clock' : 'oct'} cls="sm" />{erro}</div> : null}
          <button className="btn btn--cta" style={{ marginTop: 'auto', width: '100%' }} disabled={!!erro} onClick={gerar}><Icone n="download" cls="sm" />{formato === 'xlsx' ? 'Exportar planilha' : 'Exportar CSV'}</button>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <section className="card" aria-label="Pré-visualização">
            <div className="chead">
              <div><h3>Pré-visualização{previa ? ' · ' + previa.nome : ''}</h3><div className="cap">{erro ? 'Ajuste as opções para gerar' : registros + ' registros · ' + abas.length + ' conjunto' + (abas.length === 1 ? '' : 's') + (formato === 'xlsx' ? ' + Metodologia' : '')}</div></div>
              <span className="pill pill--soft">04</span>
            </div>
            <div className="tw">
              <table className="tbl">
                <thead><tr>{colsPrevia.map((t, i) => <th key={t} className={i > 1 ? 'r' : ''}>{t}</th>)}</tr></thead>
                <tbody>
                  {linhasPrevia.length ? linhasPrevia.map((l, i) => (
                    <tr key={i} style={{ '--r': i } as CSSProperties}>
                      {colsPrevia.map((t, j) => <td key={t} className={j > 1 ? 'r num' : ''}>{celulaPrevia(l[j])}</td>)}
                    </tr>
                  )) : <tr><td colSpan={Math.max(1, colsPrevia.length)}><div className="empty">Sem registros para exibir.</div></td></tr>}
                </tbody>
              </table>
            </div>
            {linhasPrevia.length ? <div className="foot" style={{ marginTop: 8 }}>Mostrando {linhasPrevia.length} linhas e {colsPrevia.length} de {previa?.colunas.length} colunas; o arquivo traz tudo.</div> : null}
          </section>
          {cmp && precisaCmp ? (
            <section className="card" aria-label="Checagem para o relatório ESG">
              <div className="chead"><h3>Pronto para o relatório ESG?</h3></div>
              <div className="cap" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span><Icone n={eds.every((e) => e.areaM2 && e.ocupantes) ? 'check' : 'tri'} cls="xs" /> Área e ocupação cadastradas em {eds.filter((e) => e.areaM2 && e.ocupantes).length} de {eds.length} edifícios (RN05)</span>
                <span><Icone n={eds.every((e) => (e.qualidade.validas ?? 0) >= meta) ? 'check' : 'tri'} cls="xs" /> Leituras válidas ≥ {fDec(meta * 100, 0)}% em {eds.filter((e) => (e.qualidade.validas ?? 0) >= meta).length} de {eds.length}; {eds.reduce((a, e) => a + e.leituras.falhas, 0)} falhas de sensor fora dos totais (RN08)</span>
                <span><Icone n={cmp.metodologia.fatorEmissaoKgKwh ? 'check' : 'info'} cls="xs" /> {cmp.metodologia.fatorEmissaoKgKwh ? 'Emissões de escopo 2 com ' + cmp.metodologia.fatorEmissaoKgKwh + ' kg CO2e/kWh' : 'Emissões de escopo 2 não calculadas: fator do SIN indisponível'}</span>
              </div>
            </section>
          ) : null}
          {arquivo ? (
            <section className="card card--dark" aria-label="Arquivo gerado" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <span className="rb rb--dark" aria-hidden="true"><Icone n="doc" cls="sm" /></span>
                <div style={{ display: 'flex', gap: 8 }}>
                  {arquivo.csv ? <Rb icone="copy" label="Copiar CSV" cls="rb--light" onClick={copiar} /> : null}
                  <Rb icone="download" label="Baixar novamente" cls="rb--light" onClick={gerar} />
                </div>
              </div>
              <span className="tag tag--dark" style={{ alignSelf: 'flex-start' }}>Arquivo gerado · {arquivo.n} registros{arquivo.abas > 1 ? ' · ' + arquivo.abas + ' abas' : ''}</span>
              <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: '-.02em', wordBreak: 'break-all' }}>{arquivo.nome}</div>
              {arquivo.csv ? <pre className="csv" aria-label="Início do arquivo CSV">{arquivo.csv.split(/\r?\n/).slice(0, 4).join('\n')}</pre> : null}
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
