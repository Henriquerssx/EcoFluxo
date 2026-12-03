'use client';
// Validar fatura (consultor(a) ESG), tela própria (/faturas): compara a fatura da concessionária com o
// consumo medido no mesmo período e com a tarifa contratada, por fórmulas explícitas
// (POST /api/faturas/validar). Nada é gravado. Os edifícios e as tarifas de referência vêm da comparação
// dos edifícios (GET /api/comparacao, em cache no servidor).
import { useEffect, useState, type FormEvent } from 'react';
import type { AlertaEsg, Comparacao, NivelEsg, ResultadoFatura } from '@/lib/tipos';
import { buscarComparacao, validarFatura } from '@/lib/api';
import { fDec } from '@/lib/formato';
import { Cabecalho, Icone, Segmentado } from './ui';

const NIVEL: Record<NivelEsg, { t: string; i: 'oct' | 'tri' | 'info' }> = {
  critico: { t: 'Crítico', i: 'oct' }, atencao: { t: 'Atenção', i: 'tri' }, aviso: { t: 'Aviso', i: 'info' },
};

/** Alerta do resultado da validação (desvio de tarifa ou de consumo). */
function ItemAlerta({ a }: { a: AlertaEsg }) {
  return (
    <li className={'esg-al esg-al--' + a.nivel}>
      <span className="esg-al-ic" aria-hidden="true"><Icone n={NIVEL[a.nivel].i} cls="sm" /></span>
      <div>
        <small>{NIVEL[a.nivel].t + ' · ' + a.criterio}</small>
        <b>{a.titulo}</b>
        <span>{a.detalhe}</span>
      </div>
    </li>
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

/** Tela Validar fatura (consultor): o formulário com os edifícios e as tarifas de referência da plataforma. */
export function TelaFaturas({ versao = 0 }: { versao?: number }) {
  const [d, setD] = useState<Comparacao | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    let vivo = true;
    void buscarComparacao('30').then((r) => { if (!vivo) return; if (r?.metodologia) { setD(r); setFalhou(false); } else setFalhou(true); });
    return () => { vivo = false; };
  }, [versao]);
  return (
    <>
      <Cabecalho titulo="Validar fatura" crumb="Validar fatura" eyebrow="Fatura de energia ou de água comparada com o consumo medido e a tarifa contratada" />
      {d ? (
        <div className="fat-tela"><ValidarFatura edificios={d.edificios.map((e) => e.nome)} tarifas={d.metodologia.tarifas} /></div>
      ) : (
        <section className="card"><div className={'empty' + (falhou ? ' empty--falha' : '')}>{falhou ? <><Icone n="tri" cls="sm" />Não foi possível carregar os edifícios agora. Tente “Atualizar agora”.</> : 'Carregando os edifícios…'}</div></section>
      )}
    </>
  );
}
