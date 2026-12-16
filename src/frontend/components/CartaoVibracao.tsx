'use client';
// Vibração do ar-condicionado (MPU-6050, RMS em g a cada 10 s), na Visão geral e no detalhe do ativo
// (gestão) e na ficha e na tela inicial do técnico. Mostra a leitura atual com os eixos X, Y e Z, a
// faixa (Normal, Atenção ou Crítico) pelos limites que valem para o ativo (cadastro da gestão ou
// padrão ISO 10816) e o maior valor de cada janela das últimas horas, em gráfico ou tabela. A regra da
// faixa e os textos por perfil ficam em lib/vibracao.ts. Recarrega com a versão do painel (leitura nova)
// e ao reconectar ('ecofluxo:atualizar').
import { useEffect, useId, useState } from 'react';
import type { Vibracao, VibracaoAtivo } from '@/lib/tipos';
import { buscarVibracao } from '@/lib/api';
import { fDec, haQuanto } from '@/lib/formato';
import { fG, horaJanela, mensagemVibracao, partesFaixa, situacaoVibracao, textoEixos, topoEscala, vibracaoForaDoNormal, type PerfilVibracao } from '@/lib/vibracao';
import { GraficoLinha, TabelaSerie, useTamanho } from './Graficos';
import { ChipNivel, Icone, Segmentado } from './ui';
import { useIdioma } from './IdiomaProvider';

const COR = { linha: '#0B4A5A', atencao: '#8A5300', critico: '#D5001C' };

function Grafico({ a, horas, janelaMin, tabela }: { a: VibracaoAtivo; horas: number; janelaMin: number; tabela: boolean }) {
  const [host, tam] = useTamanho<HTMLDivElement>();
  const { t } = useIdioma();
  const lab = a.serie.map((p) => horaJanela(p.em)), val = a.serie.map((p) => p.valor);
  if (tabela) {
    return <TabelaSerie labels={lab} series={[val]} colA="Hora" cols={['Maior vibração (g)']} valFmt={(v) => fG(v)} legenda={'Vibração de ' + a.nome + ' por janela de ' + janelaMin + ' min'} />;
  }
  const pico = val.reduce((m, v, i) => (v > val[m] ? i : m), 0);
  const l = a.limiares;
  return (
    <>
      <div className="lgl">
        <span><i />{t('Maior valor a cada ' + janelaMin + ' min')}</span>
        {l.atencao !== null ? <span><i className="vib-at" />{t('Atenção')}</span> : null}
        {l.critico !== null ? <span><i className="vib-cr" />{t('Crítico')}</span> : null}
      </div>
      <div className="chart vib-chart" ref={host}>
        {tam ? (
          <GraficoLinha largura={tam.w} altura={tam.h} o={{
            labels: lab, values: val, min: 0, max: topoEscala(a.serie, l), steps: 4, ml: 52, color: COR.linha,
            hlines: [...(l.atencao !== null ? [{ value: l.atencao, color: COR.atencao }] : []), ...(l.critico !== null ? [{ value: l.critico, color: COR.critico }] : [])],
            tickFmt: (v) => fDec(v, 2), valFmt: (v) => fG(v) + ' g',
            aria: 'Vibração de ' + a.nome + ' nas últimas ' + horas + ' h; pico de ' + fG(val[pico]) + ' g às ' + lab[pico],
          }} />
        ) : null}
      </div>
    </>
  );
}

function BlocoVibracao({ a, perfil, horas, janelaMin, tabela, comNome }: { a: VibracaoAtivo; perfil: PerfilVibracao; horas: number; janelaMin: number; tabela: boolean; comNome: boolean }) {
  const { t } = useIdioma();
  const s = situacaoVibracao(a);
  const msg = mensagemVibracao(s, perfil);
  const nome = comNome ? <div className="vib-nome"><b>{a.nome}</b><small>{[a.codigo, a.site, a.local].filter(Boolean).join(' · ')}</small></div> : null;
  if (s.tipo === 'vazio') {
    return (
      <div className="vib-ativo">
        {nome}
        <div className="vib-vazio"><Icone n="wave" cls="sm" /><div><b>{t('Sem leituras de vibração')}</b><span>{t(msg)}</span></div></div>
      </div>
    );
  }
  const atual = a.atual!;
  const falha = s.tipo === 'falha';
  const eixos = falha ? null : textoEixos(atual.eixos);
  return (
    <div className="vib-ativo">
      {nome}
      <div className="vib-topo">
        <div className={'vib-valor' + (falha ? ' vib-valor--falha' : '')}>
          <small>{t(s.semSinal ? 'Última leitura' : 'Agora')}</small>
          <b className="num">{falha ? t('—') : t(fG(s.valor))}{falha ? null : <i>{' g'}</i>}</b>
          {eixos ? <span className="vib-sub num">{t(eixos)}</span> : null}
        </div>
        <div className="vib-estado">
          <div className="vib-chips">
            {falha ? <span className="chip chip--atencao"><Icone n="tri" cls="sm" />{t('Falha no sensor de vibração')}</span> : <ChipNivel nivel={s.faixa} />}
            {s.semSinal ? <span className="chip chip--desconectado"><Icone n="off" cls="sm" />{t('Sem sinal')}</span> : null}
          </div>
          <p className="vib-msg">{t(msg)}</p>
          <small className="vib-sub">{t('Recebida')} {t(haQuanto(atual.em))}{atual.dispositivo ? ' · ' + atual.dispositivo : ''}</small>
        </div>
      </div>
      <p className="vib-faixa">
        <span>{t('Faixa configurada')}</span>{' '}{partesFaixa(a.limiares).map((p) => t(p)).join(' · ') || t('—')}
        <small>{t(a.limiares.origem === 'cadastro' ? 'Cadastrada pela gestão' : 'Padrão de mercado (ISO 10816)')}</small>
      </p>
      {a.serie.length >= 2 ? <Grafico a={a} horas={horas} janelaMin={janelaMin} tabela={tabela} />
        : <p className="cap vib-pouco">{t('Ainda há poucas leituras para o gráfico.')}</p>}
    </div>
  );
}

/**
 * perfil: gestão (status e prioridade) ou técnico (ação). ativo: id ou código para mostrar só um ativo.
 * embutido: dentro de outro painel (detalhe do ativo), com título h4 e sem moldura de card.
 * soForaDoNormal: só aparece com Atenção, Crítico ou falha do sensor (tela inicial do técnico).
 */
export function CartaoVibracao({ perfil, versao = 0, ativo, embutido = false, soForaDoNormal = false }: { perfil: PerfilVibracao; versao?: number; ativo?: string; embutido?: boolean; soForaDoNormal?: boolean }) {
  const { t } = useIdioma();
  const id = 'vib' + useId().replace(/:/g, '');
  const [d, setD] = useState<Vibracao | null>(null);
  const [falha, setFalha] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [tabela, setTabela] = useState(false);
  useEffect(() => {
    let vivo = true;
    const carregar = () => void buscarVibracao().then((r) => { if (!vivo) return; if (r?.ativos) { setD(r); setFalha(false); } else setFalha(true); });
    carregar();
    window.addEventListener('ecofluxo:atualizar', carregar);
    return () => { vivo = false; window.removeEventListener('ecofluxo:atualizar', carregar); };
  }, [versao, recarga]);

  const lista = (d?.ativos ?? []).filter((a) => !ativo || a.id === ativo || a.codigo === ativo);
  // Sem ar-condicionado (ou o ativo pedido não é de climatização): o cartão não aparece.
  if (d && !lista.length) return null;
  if (soForaDoNormal && !lista.some((a) => vibracaoForaDoNormal(situacaoVibracao(a)))) return null;
  const comSerie = lista.some((a) => a.serie.length >= 2 && a.atual);
  const titulo = embutido ? 'Vibração' : 'Vibração do ar-condicionado';
  const legenda = d ? 'Últimas ' + d.horas + ' h · MPU-6050' : 'MPU-6050';
  const Titulo = embutido ? 'h4' : 'h3';
  const corpo = (
    <>
      <div className="chead vib-cab">
        <div>
          <Titulo id={id + '-t'}>{t(titulo)}</Titulo>
          <div className="cap">{t(legenda)}</div>
        </div>
        {comSerie ? <Segmentado chave={id + '-tbl'} valor={tabela ? '1' : '0'} label="Forma de exibição" opcoes={[['0', 'Gráfico'], ['1', 'Tabela']]} aoMudar={(v) => setTabela(v === '1')} /> : null}
      </div>
      {!d ? (
        <div className={'empty' + (falha ? ' empty--falha' : '')} role={falha ? 'alert' : 'status'}>
          {falha ? <><Icone n="tri" cls="sm" />{t('Não foi possível carregar a vibração.')}{' '}<button type="button" className="btn btn--white" onClick={() => setRecarga((x) => x + 1)}>{t('Tentar de novo')}</button></> : t('Carregando a vibração…')}
        </div>
      ) : lista.map((a) => <BlocoVibracao key={a.id} a={a} perfil={perfil} horas={d.horas} janelaMin={d.janelaMin} tabela={tabela} comNome={!ativo} />)}
    </>
  );
  return embutido
    ? <div className="vib vib--embutido" role="group" aria-labelledby={id + '-t'}>{corpo}</div>
    : <section className="card vib" aria-labelledby={id + '-t'}>{corpo}</section>;
}
