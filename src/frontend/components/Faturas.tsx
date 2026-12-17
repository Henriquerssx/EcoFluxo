'use client';
// Validar fatura (consultor(a) ESG), tela própria (/faturas): compara a fatura da concessionária com o
// consumo medido no mesmo período e com a tarifa contratada, por fórmulas explícitas
// (POST /api/faturas/validar). Nada é gravado. Os edifícios e as tarifas de referência vêm da comparação
// dos edifícios (GET /api/comparacao, em cache no servidor).
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AlertaEsg, Comparacao, NivelEsg, ResultadoFatura } from '@/lib/tipos';
import { buscarComparacao, validarFatura } from '@/lib/api';
import { fDec } from '@/lib/formato';
import { Cabecalho, Icone, Segmentado } from './ui';
import { useIdioma } from './IdiomaProvider';

const NIVEL: Record<NivelEsg, { t: string; i: 'oct' | 'tri' | 'info' }> = {
  critico: { t: 'Crítico', i: 'oct' }, atencao: { t: 'Atenção', i: 'tri' }, aviso: { t: 'Aviso', i: 'info' },
};

/** Alerta do resultado da validação (desvio de tarifa ou de consumo). */
function ItemAlerta({ a }: { a: AlertaEsg }) {
  const { t } = useIdioma();
  return (
    <li className={'esg-al esg-al--' + a.nivel}>
      <span className="esg-al-ic" aria-hidden="true"><Icone n={NIVEL[a.nivel].i} cls="sm" /></span>
      <div>
        <small>{t(NIVEL[a.nivel].t) + ' · ' + t(a.criterio)}</small>
        <b>{t(a.titulo)}</b>
        <span>{t(a.detalhe)}</span>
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

/** Campos do formulário com erro próprio (o primeiro com erro recebe o foco ao conferir). */
type CampoFatura = 'inicio' | 'fim' | 'quantidade' | 'valor' | 'tarifa';
const ORDEM: CampoFatura[] = ['inicio', 'fim', 'quantidade', 'valor', 'tarifa'];
const positivo = (s: string, pontoDecimal = false) => { const n = Number(numero(s, pontoDecimal)); return Number.isFinite(n) && n > 0; };

/** Validação automática de fatura de energia ou de água. */
export function ValidarFatura({ edificios, tarifas }: { edificios: string[]; tarifas?: { energiaKwh: number | null; aguaM3: number | null } | null }) {
  const { t } = useIdioma();
  const [edificio, setEdificio] = useState(edificios[0] ?? '');
  const [tipo, setTipo] = useState<'energia' | 'agua'>('energia');
  const [inicio, setInicio] = useState(diasAtras(29));
  const [fim, setFim] = useState(hoje());
  const [quantidade, setQuantidade] = useState('');
  const [valor, setValor] = useState('');
  const [tarifa, setTarifa] = useState('');
  const [r, setR] = useState<ResultadoFatura | null>(null);
  const [erro, setErro] = useState('');
  const [erros, setErros] = useState<Partial<Record<CampoFatura, string>>>({});
  const [enviando, setEnviando] = useState(false);
  const resultado = useRef<HTMLDivElement>(null);
  const un = tipo === 'energia' ? 'kWh' : 'm³';
  const ed = edificio || edificios[0] || '';
  const tarifaRef = tipo === 'energia' ? tarifas?.energiaKwh : tarifas?.aguaM3;

  // O resultado recebe o foco: o leitor de tela anuncia a situação logo depois de conferir.
  useEffect(() => { if (r) resultado.current?.focus(); }, [r]);

  const mudar = (c: CampoFatura, fn: () => void) => { fn(); if (erros[c]) setErros((e) => ({ ...e, [c]: undefined })); };
  const validar = () => {
    const e: Partial<Record<CampoFatura, string>> = {};
    if (!inicio) e.inicio = 'Informe a data de início do período da fatura.';
    if (!fim) e.fim = 'Informe a data de fim do período da fatura.';
    else if (inicio && fim < inicio) e.fim = 'O fim do período deve ser depois do início.';
    if (!positivo(quantidade)) e.quantidade = 'Informe o consumo cobrado na fatura, maior que zero (ex.: ' + (tipo === 'energia' ? '1.250' : '38,5') + ').';
    if (!positivo(valor)) e.valor = 'Informe o valor total da fatura em reais, maior que zero (ex.: 1.180,40).';
    if (tarifa.trim() && !positivo(tarifa, true)) e.tarifa = 'A tarifa deve ser maior que zero. Deixe em branco para usar a referência.';
    return e;
  };
  const conferir = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validar();
    setErros(e);
    const primeiro = ORDEM.find((c) => e[c]);
    if (primeiro) { document.getElementById('fat-' + primeiro)?.focus(); return; }
    setErro(''); setEnviando(true);
    try {
      setR(await validarFatura({ edificio: ed, tipo, inicio, fim, quantidade: numero(quantidade), valor: numero(valor), tarifaContratada: tarifa.trim() ? numero(tarifa, true) : '' }));
    } catch (err) { setR(null); setErro((err as Error).message); }
    finally { setEnviando(false); }
  };
  const s = r ? SITUACAO[r.situacao] : null;
  // Atributos de acessibilidade de um campo: inválido e com a mensagem (ou a dica) associada.
  const a11y = (c: CampoFatura, dica?: string) => ({
    id: 'fat-' + c, 'aria-invalid': erros[c] ? true : undefined,
    'aria-describedby': [erros[c] ? 'fat-' + c + '-erro' : '', dica ?? ''].filter(Boolean).join(' ') || undefined,
  });
  const msg = (c: CampoFatura) => (erros[c] ? <small className="fld-erro" id={'fat-' + c + '-erro'}>{t(erros[c] as string)}</small> : null);

  return (
    <section className="card" aria-labelledby="fat-tit">
      <div className="chead"><div><h3 id="fat-tit">{t('Dados da fatura')}</h3><div className="cap">{t('Compara a fatura com o consumo medido e a tarifa contratada')}</div></div>
        <Segmentado chave="fat-tipo" valor={tipo} label="Tipo de fatura" opcoes={[['energia', 'Energia'], ['agua', 'Água']]} aoMudar={(v) => { setTipo(v); setR(null); }} />
      </div>
      <form className="fat-form" onSubmit={conferir} noValidate>
        {edificios.length > 1 ? (
          <div className="fld"><label htmlFor="fat-edificio"><span>{t('Edifício')}</span></label>
            <select className="sel" id="fat-edificio" value={ed} onChange={(e) => setEdificio(e.target.value)}>{edificios.map((n) => <option key={n} value={n}>{t(n)}</option>)}</select>
          </div>
        ) : null}
        <div className="fld"><label htmlFor="fat-inicio"><span>{t('Início do período')}</span></label>
          <input className="inp" type="date" value={inicio} max={fim} onChange={(e) => mudar('inicio', () => setInicio(e.target.value))} required {...a11y('inicio')} />{msg('inicio')}</div>
        <div className="fld"><label htmlFor="fat-fim"><span>{t('Fim do período')}</span></label>
          <input className="inp" type="date" value={fim} min={inicio} onChange={(e) => mudar('fim', () => setFim(e.target.value))} required {...a11y('fim')} />{msg('fim')}</div>
        <div className="fld"><label htmlFor="fat-quantidade"><span>{t('Consumo cobrado (' + un + ')')}</span></label>
          <input className="inp" inputMode="decimal" autoComplete="off" placeholder={t(tipo === 'energia' ? 'Ex.: 1.250' : 'Ex.: 38,5')} value={quantidade} onChange={(e) => mudar('quantidade', () => setQuantidade(e.target.value))} required {...a11y('quantidade')} />{msg('quantidade')}</div>
        <div className="fld"><label htmlFor="fat-valor"><span>{t('Valor total (R$)')}</span></label>
          <input className="inp" inputMode="decimal" autoComplete="off" placeholder={t('Ex.: 1.180,40')} value={valor} onChange={(e) => mudar('valor', () => setValor(e.target.value))} required {...a11y('valor')} />{msg('valor')}</div>
        <div className="fld"><label htmlFor="fat-tarifa"><span>{t('Tarifa contratada (R$/' + un + ', com tributos)')}</span></label>
          <input className="inp" inputMode="decimal" autoComplete="off" placeholder={t('Opcional')} value={tarifa} onChange={(e) => mudar('tarifa', () => setTarifa(e.target.value))} {...a11y('tarifa', 'fat-tarifa-dica')} />
          {msg('tarifa')}<small className="cap" id="fat-tarifa-dica">{t(tarifaRef ? 'Em branco, usa a referência do Inteli: ' + reaisUn(tarifaRef) : 'Em branco, a fatura é conferida só pelo consumo medido')}</small></div>
        <button className="btn btn--accent fat-btn" type="submit" disabled={enviando} aria-busy={enviando || undefined}><Icone n="check" cls="sm" />{t(enviando ? 'Conferindo…' : 'Conferir fatura')}</button>
      </form>
      {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{t(erro)}</div> : null}
      {r && s ? (
        <div className="fat-res" ref={resultado} tabIndex={-1} role="group" aria-labelledby="fat-sit">
          <div className={'fat-sit fat-sit--' + s.nivel} id="fat-sit"><Icone n={s.i} cls="sm" /><b>{t(s.t)}</b><span>{t(r.edificio + ' · ' + r.dias + ' dias · ' + r.diasComDados + ' com medição')}</span></div>
          <dl className="tiles fat-tiles">
            <div><dt>{t('Tarifa efetiva')}</dt><dd className="num">{t(reaisUn(r.tarifaEfetiva))}<small className="fonte">{t(r.tarifaContratada ? (r.origemTarifa === 'referencia' ? 'Referência do Inteli: ' : 'Contratada: ') + reaisUn(r.tarifaContratada) + ' (' + pct(r.desvioTarifa as number) + ')' : 'sem tarifa contratada')}</small></dd></div>
            <div><dt>{t('Consumo cobrado (' + r.unidade + ')')}</dt><dd className="num">{t(fDec(r.quantidade, 1))}<small className="fonte">{t(r.medido === null ? 'sem medição no período' : 'Medido: ' + fDec(r.medido, 3) + (r.desvioConsumo === null ? ' (medição incompleta)' : ' (' + pct(r.desvioConsumo) + ')'))}</small></dd></div>
            <div><dt>{t('Valor esperado')}</dt><dd className="num">{t(r.valorEsperado === null ? '—' : reais(r.valorEsperado))}<small className="fonte">{t('Cobrado: ' + reais(r.valor))}</small></dd></div>
            <div><dt>{t('Cobrança excedente')}</dt><dd className="num">{t(reais(r.excedente))}<small className="fonte">{t('acima do medido')}</small></dd></div>
          </dl>
          {r.alertas.length ? <ul className="esg-als">{r.alertas.map((a) => <ItemAlerta key={a.codigo} a={{ ...a, criterio: a.nivel === 'aviso' ? 'Validação' : 'Fatura' }} />)}</ul> : null}
          <details className="det-mais fat-form-det">
            <summary>{t('Fórmulas usadas')}</summary>
            <ul className="fat-formulas">{r.formulas.map((f) => <li key={f}>{t(f)}</li>)}</ul>
            <p className="cap">{t('A medição cobre os circuitos instrumentados da plataforma. Tarifa efetiva inclui tributos e bandeiras.')}{r.fonteTarifa ? t(' Tarifa de referência: ' + r.fonteTarifa + '.') : ''}</p>
          </details>
        </div>
      ) : null}
    </section>
  );
}

/** Tela Validar fatura (consultor): o formulário com os edifícios e as tarifas de referência da plataforma. */
export function TelaFaturas({ versao = 0 }: { versao?: number }) {
  const { t } = useIdioma();
  const [d, setD] = useState<Comparacao | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    let vivo = true;
    void buscarComparacao('30').then((r) => { if (!vivo) return; if (r?.metodologia) { setD(r); setFalhou(false); } else setFalhou(true); });
    return () => { vivo = false; };
  }, [versao]);
  return (
    <>
      <Cabecalho titulo="Validar fatura" crumb="Validar fatura" />
      {d ? (
        <div className="fat-tela"><ValidarFatura edificios={d.edificios.map((e) => e.nome)} tarifas={d.metodologia.tarifas} /></div>
      ) : (
        <section className="card"><div className={'empty' + (falhou ? ' empty--falha' : '')} role={falhou ? 'alert' : 'status'}>{falhou ? <><Icone n="tri" cls="sm" />{t('Não foi possível carregar os edifícios agora. Tente “Atualizar agora”.')}</> : t('Carregando os edifícios…')}</div></section>
      )}
    </>
  );
}
