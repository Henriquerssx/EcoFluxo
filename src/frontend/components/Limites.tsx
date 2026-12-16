'use client';
// Limites de alerta (RF08, Quadro 3: cadastro de limiares é do gestor(a) de facilities). Para cada
// ativo e medição monitorada, a gestão define até onde a leitura é normal, a partir de quando vira
// Atenção e Crítico, o prazo para escalonar e a janela sem repetir o alerta. Sem cadastro, valem os
// padrões das normas. A próxima leitura já usa o valor salvo.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AtivoLimites, DadosLimite, FaixaLimite, LimiteMedicao, Limites, Sentido } from '@/lib/tipos';
import { buscarLimites, restaurarLimite, salvarLimite } from '@/lib/api';
import { quando } from '@/lib/comunicacao';
import { nomeMedicao } from '@/lib/medicoes';
import { Cabecalho, Icone, Rb, Segmentado, iconeDaCategoria, useDialogo, type NomeIcone } from './ui';
import { useIdioma } from './IdiomaProvider';

const ICONE_GRUPO: Record<string, NomeIcone> = { agua: 'drop', energia: 'bolt', climatizacao: 'cpu', presenca: 'signal' };
const un = (u: string) => (u === 'C' ? '°C' : u === 'bool' || u === 'un' ? '' : u);
const n2 = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const comUn = (v: number, u: string) => n2(v) + (un(u) ? ' ' + un(u) : u === 'un' ? ' passagens' : '');

type Zona = 'normal' | 'atencao' | 'critico';
/** Zona de um valor frente às faixas (mesma regra do motor de alertas). */
function zonaDe(v: number, faixas: FaixaLimite[]): Zona {
  let z: Zona = 'normal';
  for (const f of faixas) {
    const passou = (x: number | null) => x !== null && (f.sentido === 'abaixo' ? v < x : v >= x);
    if (passou(f.critico)) return 'critico';
    if (passou(f.atencao)) z = 'atencao';
  }
  return z;
}

/** Barra com as zonas normal, atenção e crítico, na escala dos próprios limites. */
function BarraFaixas({ faixas, unidade }: { faixas: FaixaLimite[]; unidade: string }) {
  const { t } = useIdioma();
  if (unidade === 'bool') {
    return (
      <div className="lim-barra" role="img" aria-label={t('Seco: normal. Água no piso: crítico.')}>
        <div className="lim-zonas"><i className="zona--normal" style={{ width: '50%' }} /><i className="zona--critico" style={{ width: '50%' }} /></div>
        <div className="lim-marcas lim-marcas--texto"><span style={{ left: '25%' }}>{t('Seco')}</span><span style={{ left: '75%' }}>{t('Água no piso')}</span></div>
      </div>
    );
  }
  const pontos = [...new Set(faixas.flatMap((f) => [f.atencao, f.critico]).filter((x): x is number => typeof x === 'number' && Number.isFinite(x)))].sort((a, b) => a - b);
  if (!pontos.length) return <div className="lim-barra lim-barra--vazia"><span>{t('Sem limite: esta medição não gera alerta')}</span></div>;
  const vao = pontos.at(-1)! - pontos[0] || Math.abs(pontos[0]) * 0.4 || 1;
  const lo = pontos[0] - vao * 0.45, hi = pontos.at(-1)! + vao * 0.45;
  const marcas = [lo, ...pontos, hi];
  const pos = (x: number) => ((x - lo) / (hi - lo)) * 100;
  // Rótulos muito próximos (ex.: 133 e 135 V) descem para uma segunda linha.
  const baixos = new Set<number>();
  pontos.forEach((x, i) => { if (i && pos(x) - pos(pontos[i - 1]) < 8 && !baixos.has(pontos[i - 1])) baixos.add(x); });
  return (
    <div className={'lim-barra' + (baixos.size ? ' lim-barra--2' : '')} role="img" aria-label={t('Faixas: ' + textoFaixas(faixas, unidade))}>
      <div className="lim-zonas">
        {marcas.slice(0, -1).map((x, i) => {
          const z = zonaDe((x + marcas[i + 1]) / 2, faixas);
          return <i key={i} className={'zona--' + z} style={{ width: pos(marcas[i + 1]) - pos(x) + '%' }} />;
        })}
      </div>
      <div className="lim-marcas">
        {pontos.map((x) => <span key={x} className={baixos.has(x) ? 'baixo' : undefined} style={{ left: pos(x) + '%' } as CSSProperties}>{t(n2(x))}</span>)}
      </div>
    </div>
  );
}

/** Faixas em três itens curtos: Normal "117 – 133 V", Atenção "< 117 · ≥ 133 V", Crítico "< 110 · ≥ 135 V". */
function resumoFaixas(faixas: FaixaLimite[], u: string): { normal: string; atencao: string | null; critico: string | null } {
  if (u === 'bool') return { normal: 'Seco', atencao: null, critico: 'Água no piso' };
  const ac = faixas.find((f) => f.sentido === 'acima'), ab = faixas.find((f) => f.sentido === 'abaixo');
  const fim = un(u) ? ' ' + un(u) : '';
  if (!ac && !ab) return { normal: 'Sempre (sem limite)', atencao: null, critico: null };
  const iniAc = ac ? ac.atencao ?? ac.critico : null, iniAb = ab ? ab.atencao ?? ab.critico : null;
  const normal = iniAb !== null && iniAc !== null ? n2(iniAb!) + ' – ' + n2(iniAc!) + fim : iniAc !== null ? '< ' + n2(iniAc!) + fim : '≥ ' + n2(iniAb!) + fim;
  const junta = (xs: (string | null)[]) => { const v = xs.filter(Boolean); return v.length ? v.join(' · ') + fim : null; };
  return {
    normal,
    atencao: junta([ab?.atencao != null ? '< ' + n2(ab.atencao) : null, ac?.atencao != null ? '≥ ' + n2(ac.atencao) : null]),
    critico: junta([ab?.critico != null ? '< ' + n2(ab.critico) : null, ac?.critico != null ? '≥ ' + n2(ac.critico) : null]),
  };
}

/** As três faixas lado a lado, cada uma com a cor da zona. */
function ResumoFaixas({ faixas, unidade, compacto }: { faixas: FaixaLimite[]; unidade: string; compacto?: boolean }) {
  const { t } = useIdioma();
  const r = resumoFaixas(faixas, unidade);
  const itens: [string, string, string | null][] = [['normal', 'Normal', r.normal], ['atencao', 'Atenção', r.atencao], ['critico', 'Crítico', r.critico]];
  return (
    <ul className={'lim-resumo' + (compacto ? ' lim-resumo--compacto' : '')}>
      {itens.filter(([, , v]) => v).map(([z, rotulo, v]) => (
        <li key={z}>
          <i className={'zona-ponto zona--' + z} /><span>{t(rotulo)}</span>
          <b className="num">{(v as string).split(' · ').map((parte, k) => <em key={k}>{t(parte)}</em>)}</b>
        </li>
      ))}
    </ul>
  );
}

function textoFaixas(faixas: FaixaLimite[], u: string): string {
  const ac = faixas.find((f) => f.sentido === 'acima'), ab = faixas.find((f) => f.sentido === 'abaixo');
  const v = (x: number | null | undefined) => (x === null || x === undefined ? null : comUn(x, u));
  if (u === 'bool') return 'Crítico quando o sensor detecta água no piso';
  if (!ac && !ab) return 'Sem limite cadastrado';
  const normal = ab && ac ? 'Normal entre ' + v(ab.atencao ?? ab.critico) + ' e ' + v(ac.atencao ?? ac.critico)
    : ac ? 'Normal abaixo de ' + v(ac.atencao ?? ac.critico) : 'Normal a partir de ' + v(ab!.atencao ?? ab!.critico);
  const atencao = [ab?.atencao !== null && ab ? 'abaixo de ' + v(ab.atencao) : null, ac?.atencao !== null && ac ? 'a partir de ' + v(ac.atencao) : null].filter(Boolean).join(' ou ');
  const critico = [ab ? 'abaixo de ' + v(ab.critico) : null, ac ? 'a partir de ' + v(ac.critico) : null].filter(Boolean).join(' ou ');
  return [normal, atencao ? 'Atenção ' + atencao : null, critico ? 'Crítico ' + critico : null].filter(Boolean).join(' · ');
}

/** "1.234,5" ou "0,5" (pt-BR) e "0.5" viram número; vazio vira null. */
const numero = (s: string) => {
  const t = s.trim();
  if (!t) return null;
  if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.'));
  // "2.000" sem vírgula é milhar (pt-BR); "0.5" ou "2.5" é decimal.
  if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''));
  return Number(t);
};
const campo = (v: number | null) => (v === null ? '' : String(v).replace('.', ','));

/** Editor lateral: sentido, limites, escalonamento e janela sem repetição, com a prévia da barra. */
function Editor({ ativo, m, aoFechar, aoSalvar }: { ativo: AtivoLimites; m: LimiteMedicao; aoFechar: () => void; aoSalvar: (msg: string) => void }) {
  const { t } = useIdioma();
  const ref = useRef<HTMLElement>(null);
  const bool = m.unidade === 'bool';
  const editavel = m.faixas.find((f) => f.origem === 'cadastro') ?? m.faixas[0] ?? { sentido: 'acima' as Sentido, atencao: null, critico: null, fonte: '' };
  const [sentido, setSentido] = useState<Sentido>(editavel.sentido);
  const [atencao, setAtencao] = useState(campo(editavel.atencao));
  const [critico, setCritico] = useState(campo(editavel.critico));
  const [ackMin, setAckMin] = useState(String(m.ackMin));
  const [supressaoMin, setSupressaoMin] = useState(String(m.supressaoMin));
  const [erro, setErro] = useState('');
  // Campos ligados ao erro mostrado (aria-invalid e aria-describedby apontam para a mensagem).
  const [campoErro, setCampoErro] = useState<'limite' | 'prazo' | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarPadrao, setConfirmarPadrao] = useState(false);
  // Ao pedir a confirmação, o botão some: o foco vai para o Cancelar (a opção segura).
  const cancelarRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirmarPadrao) cancelarRef.current?.focus(); }, [confirmarPadrao]);

  useDialogo(ref, aoFechar, 'input');
  const falha = (msg: string, campo: 'limite' | 'prazo' | null) => { setErro(msg); setCampoErro(campo); };
  const errLimite = campoErro === 'limite' ? { 'aria-invalid': true, 'aria-describedby': 'lim-erro' } : {};
  const errPrazo = campoErro === 'prazo' ? { 'aria-invalid': true, 'aria-describedby': 'lim-erro' } : {};

  // Ao trocar o sentido, sugere os valores daquele lado (cadastro ou padrão).
  const trocarSentido = (s: Sentido) => {
    setSentido(s);
    const f = m.faixas.find((x) => x.sentido === s) ?? m.padrao.find((x) => x.sentido === s);
    setAtencao(campo(f?.atencao ?? null)); setCritico(campo(f?.critico ?? null));
  };

  const a = numero(atencao), c = numero(critico);
  const invalido = (x: number | null) => x !== null && !Number.isFinite(x);
  const msgErro = bool ? '' : invalido(a) || invalido(c) ? 'Use só números (vírgula para decimais).'
    : c === null ? 'Informe o limite crítico.'
    : sentido === 'abaixo' && a === null ? 'Abaixo do normal, informe também o limite de atenção.'
    : a !== null && sentido === 'acima' && !(a < c) ? 'O limite de atenção precisa ser menor que o crítico.'
    : a !== null && sentido === 'abaixo' && !(a > c) ? 'Abaixo do normal, o limite de atenção precisa ser maior que o crítico.' : '';
  // O outro lado segue o padrão da norma (o cadastro guarda um sentido por medição).
  const outroLado = m.padrao.filter((f) => f.sentido !== sentido);
  const previa: FaixaLimite[] = bool ? m.faixas : [{ sentido, atencao: a, critico: c, fonte: '' }, ...outroLado];

  const salvar = async () => {
    if (msgErro) { falha(msgErro, 'limite'); return; }
    if (!ackMin.trim() || !supressaoMin.trim()) { falha('Informe os dois prazos em minutos.', 'prazo'); return; }
    const dados: DadosLimite = { sentido, atencao: bool ? null : a, critico: bool ? 1 : c, ackMin: Math.round(Number(ackMin)), supressaoMin: Math.round(Number(supressaoMin)) };
    if (!Number.isFinite(dados.ackMin) || !Number.isFinite(dados.supressaoMin)) { falha('Use só números inteiros nos prazos (minutos).', 'prazo'); return; }
    setSalvando(true); falha('', null);
    try { await salvarLimite(ativo.id, m.medicao, dados); aoSalvar('Limite salvo. A próxima leitura já usa o novo valor.'); }
    catch (e) { falha((e as Error).message, null); setSalvando(false); }
  };
  const restaurar = async () => {
    setSalvando(true); falha('', null);
    try { await restaurarLimite(ativo.id, m.medicao); aoSalvar('Limite de volta ao padrão da norma.'); }
    catch (e) { falha((e as Error).message, null); setSalvando(false); setConfirmarPadrao(false); }
  };
  const u = un(m.unidade);

  return (
    <>
      <div className="scrim" role="presentation" onClick={aoFechar} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="lim-t" ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div><div className="eyebrow">{ativo.nome + ' · ' + ativo.codigo}</div><h3 id="lim-t">{t(nomeMedicao(m.medicao))}</h3></div>
          <Rb icone="x" label="Fechar" cls="rb--line" onClick={aoFechar} />
        </div>
        <section className="lim-previa" aria-label={t('Prévia das faixas')}>
          <BarraFaixas faixas={previa} unidade={m.unidade} />
          {msgErro ? <p className="cap" style={{ margin: 0 }}>{t('Ajuste os valores para ver as faixas.')}</p> : <ResumoFaixas faixas={previa} unidade={m.unidade} />}
        </section>
        <form noValidate className="form-col" onSubmit={(e) => { e.preventDefault(); void salvar(); }}>
          {bool ? (
            <p className="cap" style={{ margin: 0 }}>{t('Qualquer detecção de água no piso abre um alerta Crítico. Aqui você ajusta só os prazos.')}</p>
          ) : (
            <>
              <div className="fld">
                <span aria-hidden="true">{t('Quando avisar')}</span>
                <Segmentado chave="lim-sentido" valor={sentido} label="Quando avisar" opcoes={[['acima', 'Acima do normal'], ['abaixo', 'Abaixo do normal']]} aoMudar={trocarSentido} />
              </div>
              <div className="lim-campos">
                <label className="fld">
                  <span><i className="zona-ponto zona--atencao" />{t((sentido === 'acima' ? 'Atenção a partir de' : 'Atenção abaixo de') + (u ? ' (' + u + ')' : ''))}</span>
                  <input className="inp" inputMode="decimal" value={atencao} onChange={(e) => setAtencao(e.target.value)} placeholder={t('Opcional')} disabled={salvando} {...errLimite} />
                </label>
                <label className="fld">
                  <span><i className="zona-ponto zona--critico" />{t((sentido === 'acima' ? 'Crítico a partir de' : 'Crítico abaixo de') + (u ? ' (' + u + ')' : ''))}</span>
                  <input className="inp" inputMode="decimal" value={critico} onChange={(e) => setCritico(e.target.value)} disabled={salvando} required aria-required="true" {...errLimite} />
                </label>
              </div>
              {outroLado.length ? (
                <p className="lim-nota"><Icone n="info" cls="xs" />{t((sentido === 'acima' ? 'Abaixo do normal' : 'Acima do normal') + ' segue a norma')}</p>
              ) : null}
            </>
          )}
          <div className="lim-campos">
            <label className="fld">
              <span>{t('Escalonar para Crítico após (min)')}</span>
              <input className="inp" inputMode="numeric" value={ackMin} onChange={(e) => setAckMin(e.target.value)} disabled={salvando} {...errPrazo} />
            </label>
            <label className="fld">
              <span>{t('Após resolver, alertar de novo em (min)')}</span>
              <input className="inp" inputMode="numeric" value={supressaoMin} onChange={(e) => setSupressaoMin(e.target.value)} disabled={salvando} {...errPrazo} />
            </label>
          </div>
          <p className="lim-nota"><Icone n="info" cls="xs" />{t('Vale para todos os ativos deste tipo neste local.')}</p>
          {erro ? <div className="err" id="lim-erro" role="alert"><Icone n="oct" cls="sm" />{t(erro)}</div> : null}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <button className="btn btn--cta" style={{ flex: 1 }} type="submit" disabled={salvando}><Icone n="check" cls="sm" />{t(salvando ? 'Salvando…' : 'Salvar limite')}</button>
            {m.cadastrado && !confirmarPadrao ? <button className="btn btn--outline" type="button" onClick={() => setConfirmarPadrao(true)} disabled={salvando}><Icone n="refresh" cls="sm" />{t('Voltar ao padrão')}</button> : null}
          </div>
          {/* Voltar ao padrão apaga o valor cadastrado: pede confirmação antes. */}
          {confirmarPadrao ? (
            <div className="lim-nota" role="group" aria-labelledby="lim-conf-t" style={{ flexWrap: 'wrap', gap: 10 }}>
              <span id="lim-conf-t">{t('Apagar o limite cadastrado e voltar ao padrão da norma?')}</span>
              <button className="btn btn--outline btn--sm" type="button" onClick={() => void restaurar()} disabled={salvando}>{t('Voltar ao padrão')}</button>
              <button ref={cancelarRef} className="btn btn--line btn--sm" type="button" onClick={() => setConfirmarPadrao(false)} disabled={salvando}>{t('Cancelar')}</button>
            </div>
          ) : null}
          {m.padrao.length && m.cadastrado ? (
            <div className="lim-padrao">
              <span className="cap">{t('Padrão · ')}{[...new Set(m.padrao.map((f) => f.fonte.replace(/\s*\(.*\)$/, '')))].join(', ')}</span>
              <ResumoFaixas faixas={m.padrao} unidade={m.unidade} compacto />
            </div>
          ) : null}
        </form>
      </aside>
    </>
  );
}

function LinhaLimite({ m, editar }: { m: LimiteMedicao; editar: () => void }) {
  const { t } = useIdioma();
  const origem = m.cadastrado
    ? 'Cadastrado' + (m.atualizadoPor ? ' por ' + m.atualizadoPor.split(' ')[0] : '') + (m.atualizadoEm ? ' · ' + quando(m.atualizadoEm) : '')
    : m.padrao.length ? 'Padrão · ' + m.padrao[0].fonte.replace(/\s*\(.*\)$/, '') : 'Sem limite';
  return (
    <li className="lim-linha">
      <div className="lim-nome">
        <span className="av" aria-hidden="true"><Icone n={iconeDaCategoria(m.categoria)} /></span>
        <div><b>{t(nomeMedicao(m.medicao))}</b><small>{t('Normal: ' + resumoFaixas(m.faixas, m.unidade).normal)}</small></div>
      </div>
      <BarraFaixas faixas={m.faixas} unidade={m.unidade} />
      <div className="lim-acao">
        <span className={'tag' + (m.cadastrado ? '' : ' tag--suave')} title={t(m.faixas.map((f) => f.fonte).join(' · '))}>{t(origem)}</span>
        <button className="btn btn--line btn--sm" onClick={editar} aria-label={t('Editar limite de ' + nomeMedicao(m.medicao))}><Icone n="sliders" cls="sm" />{t('Editar')}</button>
      </div>
    </li>
  );
}

export function TelaLimites({ aviso }: { aviso: (m: string) => void }) {
  const { t } = useIdioma();
  const [d, setD] = useState<Limites | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [edicao, setEdicao] = useState<{ ativo: string; medicao: string } | null>(null);

  const carregar = useCallback(async () => { setD(await buscarLimites()); setCarregando(false); }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const ativoEd = edicao ? d?.ativos.find((a) => a.id === edicao.ativo) : null;
  const medEd = ativoEd?.medicoes.find((m) => m.medicao === edicao?.medicao) ?? null;
  const cadastrados = d?.ativos.reduce((s, a) => s + a.medicoes.filter((m) => m.cadastrado).length, 0) ?? 0;
  const total = d?.ativos.reduce((s, a) => s + a.medicoes.length, 0) ?? 0;

  return (
    <>
      <Cabecalho titulo="Limites de alerta" crumb="Limites de alerta" eyebrow={'Faixa normal e alertas · ' + cadastrados + ' de ' + total + ' cadastrados pela gestão'} />
      <section className="card lim-legenda" aria-label={t('Como os limites funcionam')}>
        <div className="lim-zonas-leg">
          <span><i className="zona-ponto zona--normal" />{t('Normal: sem alerta')}</span>
          <span><i className="zona-ponto zona--atencao" />{t('Atenção: alerta para o técnico')}</span>
          <span><i className="zona-ponto zona--critico" />{t('Crítico: alerta com prioridade')}</span>
        </div>
        <p className="cap">{t('Sem cadastro, valem as normas (ABNT e ANEEL). O valor salvo vale já na próxima leitura. Sem atendimento no prazo, o alerta sobe para Crítico.')}</p>
      </section>
      {carregando ? <div className="empty" role="status">{t('Carregando os limites…')}</div> : !d ? (
        <div className="empty" role="alert">
          {t('Não foi possível carregar os limites. Confira a conexão e tente de novo.')}{' '}
          <button type="button" className="btn btn--white" onClick={() => { setCarregando(true); void carregar(); }}>{t('Tentar de novo')}</button>
        </div>
      ) : d.ativos.map((a, i) => (
        <section className="card" key={a.id} aria-labelledby={'lim-at-' + a.id} style={{ '--i': i } as CSSProperties}>
          <div className="chead">
            <div className="lim-cab"><span className="av" aria-hidden="true"><Icone n={ICONE_GRUPO[a.grupo] ?? 'gauge'} /></span><div><h3 id={'lim-at-' + a.id}>{a.nome}</h3><div className="cap">{a.codigo + (a.local ? ' · ' + a.local : '')}</div></div></div>
          </div>
          <ul className="lim-lista">
            {a.medicoes.map((m) => <LinhaLimite key={m.medicao} m={m} editar={() => setEdicao({ ativo: a.id, medicao: m.medicao })} />)}
          </ul>
        </section>
      ))}
      {ativoEd && medEd ? (
        <Editor
          key={ativoEd.id + medEd.medicao} ativo={ativoEd} m={medEd} aoFechar={() => setEdicao(null)}
          aoSalvar={(msg) => { aviso(msg); setEdicao(null); void carregar(); }}
        />
      ) : null}
    </>
  );
}
