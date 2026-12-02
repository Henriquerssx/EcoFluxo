'use client';
// Consultor(a) ESG, na tela Comparar edifícios:
// - Alertas de sustentabilidade: critérios de desempenho do LEED O+M (energia e água medidas) contra o
//   benchmark (configurado ou mediana do portfólio), qualidade e completude dos dados e tendência;
// - Validação de fatura: compara a fatura da concessionária com o consumo medido no mesmo período e
//   com a tarifa contratada, por fórmulas explícitas (POST /api/faturas/validar). Nada é gravado.
import { useState, type FormEvent } from 'react';
import type { AlertaEsg, BenchmarkEsg, EdificioComparado, NivelEsg, ResultadoFatura } from '@/lib/tipos';
import { validarFatura } from '@/lib/api';
import { fDec } from '@/lib/formato';
import { Icone, Segmentado } from './ui';

const NIVEL: Record<NivelEsg, { t: string; i: 'oct' | 'tri' | 'info' }> = {
  critico: { t: 'Crítico', i: 'oct' }, atencao: { t: 'Atenção', i: 'tri' }, aviso: { t: 'Aviso', i: 'info' },
};

function ItemAlerta({ a, de }: { a: AlertaEsg; de?: string }) {
  return (
    <li className={'esg-al esg-al--' + a.nivel}>
      <span className="esg-al-ic" aria-hidden="true"><Icone n={NIVEL[a.nivel].i} cls="sm" /></span>
      <div>
        <small>{NIVEL[a.nivel].t + ' · ' + a.criterio + (de ? ' · ' + de : '')}</small>
        <b>{a.titulo}</b>
        <span>{a.detalhe}</span>
      </div>
    </li>
  );
}

/** Alertas de sustentabilidade dos edifícios selecionados, do mais grave ao menos grave. */
export function AlertasEsg({ eds, bench }: { eds: EdificioComparado[]; bench?: BenchmarkEsg | null }) {
  const ordem: Record<NivelEsg, number> = { critico: 0, atencao: 1, aviso: 2 };
  const lista = eds.flatMap((e) => (e.alertas ?? []).map((a) => ({ a, de: eds.length > 1 ? e.nome : undefined })))
    .sort((x, y) => ordem[x.a.nivel] - ordem[y.a.nivel]);
  const benchTxt = bench && (bench.euiKwhM2Ano || bench.aguaLOcupanteDia)
    ? 'Benchmark: ' + [bench.euiKwhM2Ano ? fDec(bench.euiKwhM2Ano, 1) + ' kWh/m²·ano' : null, bench.aguaLOcupanteDia ? fDec(bench.aguaLOcupanteDia, 1) + ' L/ocupante·dia' : null].filter(Boolean).join(' · ') + ' (' + (bench.fonte ?? '') + ')'
    : 'Sem benchmark de referência do Inteli: com dois ou mais edifícios, a comparação usa a mediana do portfólio.';
  return (
    <section className="card" aria-label="Alertas de sustentabilidade">
      <div className="chead"><div><h3>Alertas de sustentabilidade</h3><div className="cap">Critérios de desempenho do LEED O+M e qualidade dos dados</div></div></div>
      {lista.length ? <ul className="esg-als">{lista.map(({ a, de }, i) => <ItemAlerta key={i} a={a} de={de} />)}</ul>
        : <p className="cap esg-ok"><Icone n="check" cls="xs" />Nenhum alerta: desempenho dentro do benchmark e dados completos.</p>}
      <p className="cap" style={{ margin: '10px 0 0' }}>{benchTxt}</p>
    </section>
  );
}

const hoje = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);   // data de Brasília
const diasAtras = (n: number) => new Date(Date.now() - 3 * 3600000 - n * 86400000).toISOString().slice(0, 10);
/** Número digitado em pt-BR ("1.250,40") ou com ponto decimal ("0.85"): sai com ponto decimal. */
export const numero = (s: string, pontoDecimal = false) => {
  const t = s.trim().replace(/\s/g, '');
  if (pontoDecimal && !t.includes(',')) return t;   // tarifa: "1.025" é 1,025 R$, não mil
  const virgula = t.lastIndexOf(','), ponto = t.lastIndexOf('.');
  if (virgula >= 0 && ponto > virgula) return t.replace(/,/g, '');                // 1,250.40 (inglês)
  if (virgula >= 0) return t.replace(/\./g, '').replace(',', '.');                 // 1.250,40 e 0,95
  return /^[1-9]\d{0,2}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t;           // 1.250 (milhar); 0.892 (decimal)
};
const reais = (v: number) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reaisUn = (v: number) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const pct = (v: number) => (v > 0 ? '+' : '') + fDec(v * 100, 1) + '%';
const SITUACAO: Record<ResultadoFatura['situacao'], { t: string; nivel: NivelEsg | 'ok'; i: 'check' | 'oct' | 'tri' | 'info' }> = {
  consistente: { t: 'Fatura consistente', nivel: 'ok', i: 'check' },
  observacao: { t: 'Consistente, com observação', nivel: 'aviso', i: 'info' },
  conferir: { t: 'Conferir a fatura', nivel: 'atencao', i: 'tri' },
  divergente: { t: 'Fatura divergente', nivel: 'critico', i: 'oct' },
  inconclusiva: { t: 'Validação inconclusiva', nivel: 'aviso', i: 'info' },
};

/** Validação automática de fatura de energia ou de água. */
export function ValidarFatura({ edificios, tarifas }: { edificios: string[]; tarifas?: { energiaKwh: number | null; aguaM3: number | null } | null }) {
  const [edificio, setEdificio] = useState(edificios[0] ?? '');
  const [tipo, setTipo] = useState<'energia' | 'agua'>('energia');
  const [inicio, setInicio] = useState(diasAtras(29));
  const [fim, setFim] = useState(hoje());
  const [quantidade, setQuantidade] = useState('');
  const [valor, setValor] = useState('');
  const [tarifa, setTarifa] = useState('');
  const [r, setR] = useState<ResultadoFatura | null>(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const un = tipo === 'energia' ? 'kWh' : 'm³';
  const ed = edificio || edificios[0] || '';

  const conferir = async (ev: FormEvent) => {
    ev.preventDefault();
    setErro(''); setEnviando(true);
    try {
      setR(await validarFatura({ edificio: ed, tipo, inicio, fim, quantidade: numero(quantidade), valor: numero(valor), tarifaContratada: tarifa.trim() ? numero(tarifa, true) : '' }));
    } catch (e) { setR(null); setErro((e as Error).message); }
    finally { setEnviando(false); }
  };
  const s = r ? SITUACAO[r.situacao] : null;

  return (
    <section className="card" aria-label="Validação de fatura">
      <div className="chead"><div><h3>Validar fatura</h3><div className="cap">Compara a fatura com o consumo medido e a tarifa contratada</div></div>
        <Segmentado chave="fat-tipo" valor={tipo} label="Tipo de fatura" opcoes={[['energia', 'Energia'], ['agua', 'Água']]} aoMudar={(v) => { setTipo(v); setR(null); }} />
      </div>
      <form className="fat-form" onSubmit={conferir} noValidate>
        {edificios.length > 1 ? (
          <label className="fld"><span>Edifício</span>
            <select className="sel" value={ed} onChange={(e) => setEdificio(e.target.value)}>{edificios.map((n) => <option key={n}>{n}</option>)}</select>
          </label>
        ) : null}
        <label className="fld"><span>Início do período</span><input className="inp" type="date" value={inicio} max={fim} onChange={(e) => setInicio(e.target.value)} required /></label>
        <label className="fld"><span>Fim do período</span><input className="inp" type="date" value={fim} min={inicio} onChange={(e) => setFim(e.target.value)} required /></label>
        <label className="fld"><span>{'Consumo cobrado (' + un + ')'}</span><input className="inp" inputMode="decimal" placeholder={tipo === 'energia' ? 'Ex.: 1.250' : 'Ex.: 38,5'} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} required /></label>
        <label className="fld"><span>Valor total (R$)</span><input className="inp" inputMode="decimal" placeholder="Ex.: 1.180,40" value={valor} onChange={(e) => setValor(e.target.value)} required /></label>
        <label className="fld"><span>{'Tarifa contratada (R$/' + un + ', com tributos)'}</span><input className="inp" inputMode="decimal" placeholder={(() => { const v = tipo === 'energia' ? tarifas?.energiaKwh : tarifas?.aguaM3; return v ? 'Padrão do Inteli: ' + v.toLocaleString('pt-BR') : 'Tarifa do contrato'; })()} value={tarifa} onChange={(e) => setTarifa(e.target.value)} /></label>
        <button className="btn btn--accent fat-btn" type="submit" disabled={enviando || !quantidade || !valor}><Icone n="check" cls="sm" />{enviando ? 'Conferindo…' : 'Conferir fatura'}</button>
      </form>
      {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
      {r && s ? (
        <div className="fat-res" aria-live="polite">
          <div className={'fat-sit fat-sit--' + s.nivel}><Icone n={s.i} cls="sm" /><b>{s.t}</b><span>{r.edificio + ' · ' + r.dias + ' dias · ' + r.diasComDados + ' com medição'}</span></div>
          <dl className="tiles fat-tiles">
            <div><dt>Tarifa efetiva</dt><dd className="num">{reaisUn(r.tarifaEfetiva)}<small className="fonte">{r.tarifaContratada ? (r.origemTarifa === 'referencia' ? 'referência do Inteli ' : 'contratada ') + reaisUn(r.tarifaContratada) + ' (' + pct(r.desvioTarifa as number) + ')' : 'sem tarifa contratada'}</small></dd></div>
            <div><dt>{'Consumo (' + r.unidade + ')'}</dt><dd className="num">{fDec(r.quantidade, 1) + ' cobrado'}<small className="fonte">{r.medido === null ? 'sem medição no período' : fDec(r.medido, 3) + ' medido' + (r.desvioConsumo === null ? ' (medição incompleta)' : ' (' + pct(r.desvioConsumo) + ')')}</small></dd></div>
            <div><dt>Valor esperado</dt><dd className="num">{r.valorEsperado === null ? '—' : reais(r.valorEsperado)}<small className="fonte">{'cobrado ' + reais(r.valor)}</small></dd></div>
            <div><dt>Cobrança excedente</dt><dd className="num">{reais(r.excedente)}<small className="fonte">acima do medido</small></dd></div>
          </dl>
          {r.alertas.length ? <ul className="esg-als">{r.alertas.map((a) => <ItemAlerta key={a.codigo} a={{ ...a, criterio: a.nivel === 'aviso' ? 'Validação' : 'Fatura' }} />)}</ul> : null}
          <details className="det-mais fat-form-det">
            <summary>Fórmulas usadas</summary>
            <ul className="fat-formulas">{r.formulas.map((f) => <li key={f}>{f}</li>)}</ul>
            <p className="cap">A medição cobre os circuitos instrumentados da plataforma. Tarifa efetiva inclui tributos e bandeiras.{r.fonteTarifa ? ' Tarifa de referência: ' + r.fonteTarifa + '.' : ''}</p>
          </details>
        </div>
      ) : null}
    </section>
  );
}
