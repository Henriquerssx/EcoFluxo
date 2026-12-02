'use client';
// Comparar edifícios (consultor(a) de sustentabilidade ESG): os mesmos critérios para todos os prédios
// (documentação, seção 3.4.4.3). A tela vai do resumo ao detalhe:
//   1. quatro números do grupo selecionado (energia e água por ocupante, projeção anual e qualidade);
//   2. o consumo de cada dia do período e, com dois ou mais edifícios, a comparação entre eles;
//   3. o que a plataforma comprova para o LEED O+M e o índice ponderado;
//   4. a tabela por edifício (com dois ou mais) e a rastreabilidade, recolhida.
// Valores pequenos da bancada mudam de unidade (kWh -> Wh, m³ -> L) para ficarem legíveis.
import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Comparacao } from '@/lib/tipos';
import { buscarComparacao } from '@/lib/api';
import { dataHoraBrt, fDec, haQuanto } from '@/lib/formato';
import { fmt, fmtPct, ORIGEM_HORA } from '@/lib/esg';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { Cabecalho, Icone, Segmentado, iconeDaMedicao, type NomeIcone } from './ui';
import { AlertasEsg, ValidarFatura } from './Faturas';

type Ind = 'energia' | 'agua';
type Base = 'ocupante' | 'area' | 'absoluto';
export type PeriodoEsg = '7' | '30' | '90';
const PERIODOS: [PeriodoEsg, string][] = [['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['90', 'Últimos 90 dias']];

/** Unidade legível: abaixo de 1, kWh vira Wh, m³ vira L e L vira mL (o resto da unidade se mantém). */
const MENORES: [string, string][] = [['kWh', 'Wh'], ['m³', 'L'], ['L', 'mL']];
function escala(ref: number | null, un: string): { f: number; un: string } {
  if (ref === null || !Number.isFinite(ref) || ref === 0 || Math.abs(ref) >= 1) return { f: 1, un };
  for (const [de, para] of MENORES) {
    if (un === de || un.startsWith(de + '/')) {
      const r = escala(ref * 1000, para + un.slice(de.length));
      return { f: 1000 * r.f, un: r.un };
    }
  }
  return { f: 1, un };
}
const comUn = (v: number | null, un: string) => {
  if (v === null) return { valor: '—', un: '' };
  const e = escala(v, un);
  return { valor: fmt(v * e.f), un: e.un };
};
const txt = (v: number | null, un: string) => { const x = comUn(v, un); return x.un ? x.valor + ' ' + x.un : x.valor; };

const soma = (l: (number | null)[]) => (!l.length || l.every((v) => v === null) ? null : l.reduce<number>((a, v) => a + (v ?? 0), 0));
const div = (a: number | null, b: number | null) => (a === null || !b ? null : a / b);

/** Intensidade de um edifício no indicador e na base escolhidos. */
function intensidade(e: { energiaKwh: number | null; aguaM3: number | null; areaM2: number | null; ocupantes: number | null }, ind: Ind, base: Base, dias: number) {
  const bruto = ind === 'energia' ? e.energiaKwh : e.aguaM3;
  if (base === 'absoluto') return bruto;
  if (base === 'area') return bruto === null || !e.areaM2 ? null : (bruto * 365) / dias / e.areaM2;
  if (bruto === null || !e.ocupantes) return null;
  return ind === 'agua' ? (bruto * 1000) / e.ocupantes / dias : bruto / e.ocupantes;
}
const unidade = (ind: Ind, base: Base) =>
  base === 'absoluto' ? (ind === 'energia' ? 'kWh' : 'm³') : base === 'area' ? (ind === 'energia' ? 'kWh/m²·ano' : 'm³/m²·ano') : ind === 'energia' ? 'kWh/ocupante' : 'L/ocupante·dia';

function Numero({ icone, rotulo, valor, un, linha, estado = 'ok', sic = 'info', escuro }: { icone: NomeIcone; rotulo: string; valor: string; un: string; linha: string; estado?: 'ok' | 'warn'; sic?: NomeIcone; escuro?: boolean }) {
  return (
    <section className={'card kpi esg-num' + (escuro ? ' card--dark' : '')}>
      <div className="top-row">
        <span className={'rb ' + (escuro ? 'rb--dark' : 'rb--line') + ' rb--sm'} aria-hidden="true"><Icone n={icone} cls="sm" /></span>
        <span className="lb">{rotulo}</span>
      </div>
      <div className="big num">{valor}{un ? <small>{un}</small> : null}</div>
      <div className={'kst ' + estado}><Icone n={sic} />{linha}</div>
    </section>
  );
}

// LEED v4.1 O+M: 90 dos 100 pontos vêm destas cinco categorias de desempenho.
type Cobertura = 'medido' | 'parcial' | 'fora';
const CHIP: Record<Cobertura, [string, string]> = { medido: ['chip--normal', 'Medido'], parcial: ['chip--atencao', 'Parcial'], fora: ['chip--plain', 'Fora'] };
const LEED: [string, number, Cobertura, string][] = [
  ['Energia', 33, 'medido', 'kWh por ocupante e por m²'],
  ['Água', 15, 'medido', 'Litros por ocupante por dia'],
  ['Experiência humana', 20, 'parcial', 'Temperatura e umidade; faltam CO₂ e TVOC'],
  ['Transporte', 14, 'fora', 'Pesquisa de deslocamento'],
  ['Resíduos', 8, 'fora', 'Pesagem e destinação'],
];
const MEDIDOS = 48;

export function TelaComparar({ versao = 0 }: { versao?: number }) {
  const [ind, setInd] = useState<Ind>('energia');
  // RN05: o indicador por colaborador vem primeiro (prioridade da JLL no kickoff).
  const [base, setBase] = useState<Base>('ocupante');
  const [periodo, setPeriodo] = useState<PeriodoEsg>('30');
  const [d, setD] = useState<Comparacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [fora, setFora] = useState<Set<string>>(new Set());

  useEffect(() => { setCarregando(true); setD(null); }, [periodo]);
  useEffect(() => {
    let vivo = true;
    void buscarComparacao(periodo).then((r) => {
      if (!vivo) return;
      if (r && r.metodologia) { setD(r); setFalhou(false); } else setFalhou(true);
      setCarregando(false);
    });
    return () => { vivo = false; };
  }, [periodo, versao]);

  const todos = useMemo(() => d?.edificios ?? [], [d]);
  const eds = useMemo(() => todos.filter((e) => !fora.has(e.nome)), [todos, fora]);
  const dias = d?.dias ?? Number(periodo);
  const varios = eds.length > 1;
  const alternar = (nome: string) => setFora((f) => { const n = new Set(f); if (n.has(nome)) n.delete(nome); else n.add(nome); return n; });

  // Grupo selecionado: totais somados e intensidades sobre a área e a ocupação somadas.
  const g = useMemo(() => {
    const total = eds.reduce((a, e) => a + e.leituras.total, 0);
    const porDia = (k: 'energia' | 'agua') => {
      const s = eds.map((e) => e.porDia[k]).filter((x): x is number[] => !!x);
      return s.length ? s[0].map((_, i) => s.reduce((a, x) => a + (x[i] ?? 0), 0)) : null;
    };
    return {
      energiaKwh: soma(eds.map((e) => e.energiaKwh)), aguaM3: soma(eds.map((e) => e.aguaM3)),
      areaM2: soma(eds.map((e) => e.areaM2)), ocupantes: soma(eds.map((e) => e.ocupantes)),
      validas: total ? eds.reduce((a, e) => a + e.leituras.validas, 0) / total : null,
      falhas: eds.reduce((a, e) => a + e.leituras.falhas, 0),
      diasComDados: eds.length ? Math.min(...eds.map((e) => Math.min(e.diasComDados.energia, e.diasComDados.agua))) : 0,
      emissoes: soma(eds.map((e) => e.emissoesKgCo2e)),
      dia: { energia: porDia('energia'), agua: porDia('agua') },
      referencia: eds.find((e) => e.referenciaCadastro)?.referenciaCadastro ?? null,
    };
  }, [eds]);
  const meta = d?.metodologia.metaQualidade ?? 0.95;
  const anual = (v: number | null) => (v === null ? null : (v * 365) / dias);
  const eOc = comUn(div(g.energiaKwh, g.ocupantes), 'kWh/ocupante');
  const aOc = comUn(g.aguaM3 === null || !g.ocupantes ? null : (g.aguaM3 * 1000) / g.ocupantes / dias, 'L/ocupante·dia');
  const eAno = comUn(anual(g.energiaKwh), 'kWh');
  const eui = g.energiaKwh === null || !g.areaM2 ? null : anual(g.energiaKwh)! / g.areaM2;
  const wui = g.aguaM3 === null || !g.areaM2 ? null : anual(g.aguaM3)! / g.areaM2;
  const periodoTxt = PERIODOS.find((p) => p[0] === periodo)?.[1] ?? '';
  const qualidadeOk = (g.validas ?? 0) >= meta && g.diasComDados >= meta * dias;
  // Destaques para o relatório: emissões de escopo 2, tendência dentro do período e cobertura.
  const fator = d?.metodologia.fatorEmissaoKgKwh ?? null;
  const emis = g.emissoes === null ? null : g.emissoes >= 1000 ? { v: g.emissoes / 1000, un: 't CO₂e' } : g.emissoes >= 1 || g.emissoes === 0 ? { v: g.emissoes, un: 'kg CO₂e' } : { v: g.emissoes * 1000, un: 'g CO₂e' };
  const tendencia = (() => {
    const s = g.dia.energia;
    if (!s || s.length < 4) return null;
    const meio = Math.floor(s.length / 2);
    const a = s.slice(0, meio).reduce((x, y) => x + y, 0), b = s.slice(s.length - meio).reduce((x, y) => x + y, 0);
    return a > 0 ? ((b - a) / a) * 100 : null;
  })();
  const cobertura = dias ? g.diasComDados / dias : 0;

  // Consumo do grupo no tempo: por dia até 31 dias; acima disso, por semana (13 barras em 90 dias, em
  // vez de 90 barras finas). As semanas contam a partir do fim, para a última barra terminar hoje.
  const diaria = ind === 'energia' ? g.dia.energia : g.dia.agua;
  const semanal = dias > 31;
  const rotuloDia = (i: number) => (d?.inicioDosDias[i] ? dataHoraBrt(d.inicioDosDias[i]).slice(0, 5) : '');
  const serie: { v: number; ini: number; fim: number }[] = [];
  if (diaria) {
    const passo = semanal ? 7 : 1;
    for (let fim = diaria.length; fim > 0; fim -= passo) {
      const ini = Math.max(0, fim - passo);
      serie.unshift({ v: diaria.slice(ini, fim).reduce((a, b) => a + b, 0), ini, fim: fim - 1 });
    }
  }
  const rotulo = (b: { ini: number; fim: number }) => (b.ini === b.fim ? rotuloDia(b.ini) : rotuloDia(b.ini) + '–' + rotuloDia(b.fim));
  const maxDia = serie.length ? Math.max(...serie.map((b) => b.v), 0) : 0;
  const escDia = escala(maxDia, ind === 'energia' ? 'kWh' : 'm³');
  const pico = serie.find((b) => b.v === maxDia) ?? null;
  const mediaDia = diaria ? diaria.reduce((a, b) => a + b, 0) / diaria.length : null;
  const escMedia = escala(mediaDia, ind === 'energia' ? 'kWh' : 'm³');

  // Comparação entre edifícios (dois ou mais).
  const valoresCmp = eds.map((e) => intensidade(e, ind, base, dias));
  const maxCmp = Math.max(...valoresCmp.map((v) => v ?? 0), 0);
  const escCmp = escala(maxCmp, unidade(ind, base));
  const comValor = valoresCmp.filter((v): v is number => v !== null);
  const melhor = comValor.length ? Math.min(...comValor) : null;
  const ranking = useMemo(() => [...eds].sort((a, b) => (a.posicao ?? 99) - (b.posicao ?? 99) || a.nome.localeCompare(b.nome, 'pt-BR')), [eds]);
  const primeiro = ranking.find((e) => e.indice !== null) ?? null;
  // Tabela por edifício: uma escala por coluna (a do maior valor), com a unidade no cabeçalho.
  const maiorDe = (f: (e: (typeof eds)[number]) => number | null) => Math.max(0, ...eds.map((e) => f(e) ?? 0));
  const escE = escala(maiorDe((e) => e.intensidades.kwhPorOcupante), 'kWh/ocupante');
  const escA = escala(maiorDe((e) => e.intensidades.litrosPorOcupanteDia), 'L/ocupante·dia');
  const escU = escala(maiorDe((e) => e.intensidades.euiAnualKwhM2), 'kWh/m²·ano');
  const motivos = [...new Set(eds.flatMap((e) => e.motivos))];
  const fontes = eds.reduce((a, e) => a + e.fontes.length, 0);

  return (
    <>
      <Cabecalho
        titulo="Comparar edifícios" crumb={'Comparar edifícios · ' + eds.length + ' de ' + todos.length + ' edifício' + (todos.length === 1 ? '' : 's')}
        acoes={
          <>
            <Segmentado chave="cmp-ind" valor={ind} label="Indicador" opcoes={[['energia', 'Energia'], ['agua', 'Água']]} aoMudar={setInd} />
            <label className="sr" htmlFor="cmp-per">Período</label>
            <select className="sel" id="cmp-per" value={periodo} onChange={(e) => setPeriodo(e.target.value as PeriodoEsg)}>
              {PERIODOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </>
        }
      />

      {!carregando && falhou && !d ? (
        <div className="aviso-disp" role="alert"><Icone n="tri" />Não foi possível carregar a comparação agora. Tente &quot;Atualizar agora&quot;.</div>
      ) : null}

      {/* Edifícios: seleção (com mais de um) ou a base de área e ocupação (com um só). */}
      {todos.length > 1 ? (
        <div className="esg-base" role="group" aria-label="Edifícios na comparação">
          {todos.map((e) => (
            <label className="tog" key={e.nome}>
              <input type="checkbox" checked={!fora.has(e.nome)} onChange={() => alternar(e.nome)} />
              <span className="k"><Icone n="check" /></span>{e.nome}
            </label>
          ))}
        </div>
      ) : eds[0] ? (
        <div className="esg-base">
          <span className="av" aria-hidden="true"><Icone n="building" /></span>
          <span><b>{eds[0].nome}</b>{' · ' + txt(eds[0].areaM2, 'm²') + ' · ' + (eds[0].ocupantes === null ? 'ocupação não cadastrada' : fmt(eds[0].ocupantes) + ' ocupantes')}</span>
          {g.referencia ? <span className="chip chip--plain" title={g.referencia}>referência Inteli</span> : null}
          <span className="cap esg-base-nota">Com um segundo edifício, a tela compara os dois e calcula o índice.</span>
        </div>
      ) : null}

      <div className="grid g4">
        <Numero escuro icone="bolt" rotulo={'Energia por ocupante · ' + dias + ' dias'} valor={eOc.valor} un={eOc.un}
          linha={txt(g.energiaKwh, 'kWh') + ' no total · ' + txt(eui, 'kWh/m²·ano')} sic="leaf" />
        <Numero icone="drop" rotulo="Água por ocupante, por dia" valor={aOc.valor} un={aOc.un}
          linha={txt(g.aguaM3, 'm³') + ' no total · ' + txt(wui, 'm³/m²·ano')} sic="leaf" />
        <Numero icone="wave" rotulo="Energia em 12 meses" valor={eAno.valor} un={eAno.un}
          linha={'água ' + txt(anual(g.aguaM3), 'm³') + (g.emissoes !== null ? ' · ' + fmt(anual(g.emissoes)!) + ' kg CO₂e' : '') + ' · no ritmo atual'} sic="clock" />
        <Numero icone="check" rotulo="Leituras válidas" valor={g.validas === null ? '—' : fDec(g.validas * 100, 1)} un={g.validas === null ? '' : '%'}
          linha={!d || !eds.length ? (carregando ? 'Calculando…' : 'Sem dados') : g.diasComDados + ' de ' + dias + ' dias com dados · ' + g.falhas + ' falhas excluídas'}
          estado={!d || !eds.length || qualidadeOk ? 'ok' : 'warn'} sic={!d || !eds.length ? 'clock' : qualidadeOk ? 'check' : 'tri'} />
      </div>

      {d && eds.length ? (
        <section className="esg-dest" aria-label="Destaques para o relatório ESG">
          <div className="esg-dest-it">
            <span className="esg-dest-ic" aria-hidden="true"><Icone n="leaf" cls="sm" /></span>
            <div><small>Emissões de escopo 2 · {dias} dias</small>
              <b className="num">{emis ? fmt(emis.v) + ' ' + emis.un : '—'}</b>
              <span>{fator ? fDec(fator, 4) + ' kg CO₂e/kWh · ' + (d.metodologia.fonteFatorEmissao ?? 'fator do SIN') : 'fator do SIN não configurado'}</span></div>
          </div>
          <div className={'esg-dest-it' + (tendencia === null ? '' : tendencia > 5 ? ' esg-dest-it--warn' : tendencia < -5 ? ' esg-dest-it--ok' : '')}>
            <span className="esg-dest-ic" aria-hidden="true"><Icone n="wave" cls="sm" /></span>
            <div><small>Tendência da energia no período</small>
              <b className="num">{tendencia === null ? '—' : (tendencia > 0 ? '+' : '') + fDec(tendencia, 1) + '%'}</b>
              <span>{tendencia === null ? 'Poucos dias com dados' : 'segunda metade × primeira metade · ' + (tendencia > 5 ? 'consumo subindo' : tendencia < -5 ? 'consumo caindo' : 'estável')}</span></div>
          </div>
          <div className={'esg-dest-it ' + (qualidadeOk ? 'esg-dest-it--ok' : 'esg-dest-it--warn')}>
            <span className="esg-dest-ic" aria-hidden="true"><Icone n={qualidadeOk ? 'check' : 'tri'} cls="sm" /></span>
            <div><small>Dados para o relatório</small>
              <b>{qualidadeOk ? 'Prontos' : cobertura >= 0.75 ? 'Cobertura parcial' : 'Cobertura insuficiente'}</b>
              <span>{fDec(cobertura * 100, 0) + '% dos dias com dados · ' + (g.validas === null ? '—' : fDec(g.validas * 100, 1) + '% válidas') + ' · meta ' + fDec(meta * 100, 0) + '%'}</span></div>
          </div>
        </section>
      ) : null}

      <div className="grid g21">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <section className="card" aria-label={'Consumo ' + (semanal ? 'semanal' : 'diário') + ' de ' + (ind === 'energia' ? 'energia' : 'água')}>
            <div className="chead">
              <div><h3>{(ind === 'energia' ? 'Energia' : 'Água') + (semanal ? ' por semana' : ' por dia')}</h3>
                <div className="cap">{escDia.un + ' · ' + periodoTxt + (mediaDia !== null && pico && maxDia > 0 ? ' · média ' + fmt(mediaDia * escMedia.f) + ' ' + escMedia.un + '/dia · pico ' + fmt(maxDia * escDia.f) + ' ' + escDia.un + (semanal ? ' na semana ' : ' em ') + rotulo(pico) : '')}</div>
              </div>
            </div>
            {carregando ? <div className="empty">Calculando o consumo do período…</div> : serie.length && maxDia > 0 ? (
              <>
                <div className={'dbars' + (semanal ? ' dbars--sem' : '')} role="img" aria-label={'Consumo ' + (semanal ? 'semanal' : 'diário') + '; pico de ' + fmt(maxDia * escDia.f) + ' ' + escDia.un + ' em ' + (pico ? rotulo(pico) : '')}>
                  {serie.map((b) => (
                    <div key={b.ini} className={'d' + (b === pico ? ' pico' : '') + (b.v === 0 ? ' vazio' : '')} data-tip={rotulo(b) + (b.fim - b.ini + 1 < (semanal ? 7 : 1) ? ' (' + (b.fim - b.ini + 1) + ' dias)' : '') + ' · ' + (b.v === 0 ? 'sem consumo medido' : fmt(b.v * escDia.f) + ' ' + escDia.un)}>
                      <i style={{ height: (b.v === 0 ? 2 : Math.max(3, (b.v / maxDia) * 100)).toFixed(1) + '%' }} />
                    </div>
                  ))}
                </div>
                <div className="dbars-x" aria-hidden="true"><span>{rotuloDia(0)}</span><span>{rotuloDia(Math.floor((diaria?.length ?? 0) / 2))}</span><span>{rotuloDia((diaria?.length ?? 1) - 1)}</span></div>
              </>
            ) : <div className="empty">Nenhuma leitura válida de {ind === 'energia' ? 'energia' : 'água'} no período.</div>}
          </section>

          {varios ? (
            <section className="card" aria-label="Comparação entre edifícios">
              <div className="chead">
                <div><h3>Comparação entre edifícios</h3><div className="cap">{escCmp.un + ' · ' + periodoTxt}</div></div>
                <Segmentado chave="cmp-base" valor={base} label="Normalização" opcoes={[['ocupante', 'Por ocupante'], ['area', 'Por m²'], ['absoluto', 'Total']]} aoMudar={setBase} />
              </div>
              <ul className="cmp-list">
                {eds.map((e, i) => {
                  const v = valoresCmp[i];
                  return (
                    <li key={e.nome} data-tip={e.nome + ' · ' + (v === null ? 'sem dado ou sem cadastro' : fmt(v * escCmp.f) + ' ' + escCmp.un)}>
                      <span className="n">{e.nome}</span>
                      <span className="b"><i className={base !== 'absoluto' && v !== null && v === melhor ? 'melhor' : ''} style={{ width: (v === null || !maxCmp ? 0 : Math.max(2, (v / maxCmp) * 100)).toFixed(1) + '%' }} /></span>
                      <span className="v num">{v === null ? <span className="cap">sem dado</span> : fmt(v * escCmp.f)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>

        <section className="card" aria-label="Desempenho LEED O+M" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="chead" style={{ margin: 0 }}><div><h3>LEED O+M</h3><div className="cap">O que a plataforma comprova (v4.1)</div></div></div>
          <div className="leed-cob">
            <div className="big num">{MEDIDOS}<small>de 90 pts</small></div>
            <span className="cap">medidos de forma contínua</span>
            <div className="hbar" aria-hidden="true"><span><i style={{ width: ((MEDIDOS / 90) * 100).toFixed(1) + '%' }} /></span></div>
          </div>
          <ul className="plist leed">
            {LEED.map(([nome, pts, cob, det]) => (
              <li key={nome}>
                <span className="leed-pts num">{pts}</span>
                <div className="t"><b>{nome}</b><small>{det}</small></div>
                <span className={'chip ' + CHIP[cob][0]}>{CHIP[cob][1]}</span>
              </li>
            ))}
          </ul>
          <div className="leed-indice" title={motivos.join('; ')}>
            <span className="cap">Índice ponderado</span>
            {primeiro ? (
              <b className="num">{fDec(primeiro.indice as number, 1)}<small>{' · ' + primeiro.nome}</small></b>
            ) : <span className="cap">{varios ? 'nenhum edifício elegível' : 'precisa de dois edifícios'}</span>}
          </div>
        </section>
      </div>

      {d && eds.length ? (
        <div className="grid g2" style={{ alignItems: 'start' }}>
          <AlertasEsg eds={eds} bench={d.metodologia.benchmark} />
          <ValidarFatura edificios={todos.map((e) => e.nome)} tarifas={d.metodologia.tarifas} />
        </div>
      ) : null}

      {varios ? (
        <section className="card" aria-label="Indicadores por edifício">
          <div className="chead"><div><h3>Por edifício</h3><div className="cap">{periodoTxt} · ordenado pelo índice ponderado</div></div></div>
          <div className="tw">
            <table className="tbl">
              <thead><tr><th>Edifício</th><th className="r">{'Energia (' + escE.un + ')'}</th><th className="r">{'Água (' + escA.un + ')'}</th><th className="r">{'EUI (' + escU.un + ')'}</th><th className="r">Válidas</th><th className="r">Índice</th></tr></thead>
              <tbody>
                {ranking.map((e, i) => (
                  <tr key={e.nome} style={{ '--r': i } as CSSProperties}>
                    <td><div className="who"><span className="av">{e.posicao ?? <Icone n="building" />}</span><div><b>{e.nome}</b><small>{txt(e.areaM2, 'm²') + ' · ' + (e.ocupantes === null ? 'sem ocupação' : fmt(e.ocupantes) + ' ocup.')}</small></div></div></td>
                    <td className="r num">{e.intensidades.kwhPorOcupante === null ? '—' : fmt(e.intensidades.kwhPorOcupante * escE.f)}</td>
                    <td className="r num">{e.intensidades.litrosPorOcupanteDia === null ? '—' : fmt(e.intensidades.litrosPorOcupanteDia * escA.f)}</td>
                    <td className="r num">{e.intensidades.euiAnualKwhM2 === null ? '—' : fmt(e.intensidades.euiAnualKwhM2 * escU.f)}</td>
                    <td className="r num">{fmtPct(e.qualidade.validas)}</td>
                    <td className="r num" title={e.motivos.join('; ')}>{e.indice === null ? <span className="cap">fora</span> : fDec(e.indice, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <details className="card det-mais esg-rastro">
        <summary>Rastreabilidade dos dados <span className="cap">· {fontes} fonte{fontes === 1 ? '' : 's'}: ativo, dispositivo e sensor de cada número</span></summary>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Medição</th><th>Ativo</th><th>Dispositivo</th><th className="r">Última leitura</th><th>Status</th><th className="r">No período</th></tr></thead>
            <tbody>
              {eds.map((e) => (
                <Fragment key={e.nome}>
                  {varios ? <tr><td colSpan={6} className="esg-grupo"><Icone n="building" cls="xs" /> {e.nome}</td></tr> : null}
                  {e.fontes.length ? e.fontes.map((f) => (
                    <tr key={e.nome + f.dispositivo + f.medicao}>
                      <td><div className="who"><span className="av"><Icone n={iconeDaMedicao(f.medicao)} /></span><div><b>{nomeMedicao(f.medicao)}</b><small>{f.sensor ?? 'sensor não informado'}</small></div></div></td>
                      <td>{f.ativo ? <><b style={{ fontWeight: 500 }}>{f.ativo.nome}</b><div className="cap">{f.ativo.codigo}</div></> : <span className="cap">Sem ativo</span>}</td>
                      <td>{f.dispositivo}</td>
                      <td className="r num">{f.ultima ? valorLeitura(f.ultima) : '—'}<div className="cap" title={f.ultima ? ORIGEM_HORA[f.ultima.horaOrigem ?? 'dispositivo'] : undefined}>{f.ultima ? haQuanto(f.ultima.em) + (f.ultima.horaOrigem && f.ultima.horaOrigem !== 'dispositivo' && f.ultima.horaOrigem !== 'legado' ? ' · hora ' + (f.ultima.horaOrigem === 'recepcao' ? 'provisória' : f.ultima.horaOrigem) : '') : ''}</div></td>
                      <td>{f.ultima ? (f.ultima.status === 'STATUS_SENSOR_FAULT'
                        ? <span className="chip chip--critico"><Icone n="tri" cls="sm" />Falha</span>
                        : <span className="chip chip--normal"><Icone n="check" cls="sm" />Válida</span>) : <span className="cap">—</span>}</td>
                      <td className="r num">{f.consumo === null ? <span className="cap">referência</span> : txt(f.consumo, f.unidadeConsumo ?? '')}{f.diasComDados !== null ? <div className="cap">{f.diasComDados + ' de ' + dias + ' dias'}</div> : null}</td>
                    </tr>
                  )) : <tr><td colSpan={6}><div className="empty">Nenhuma medição de consumo recebida.</div></td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="foot" style={{ marginTop: 8 }}>Só energia e volume acumulados entram nos totais; potência e vazão são referência. Leituras com falha aparecem aqui, mas ficam fora dos cálculos (RN08).</div>
      </details>
    </>
  );
}
