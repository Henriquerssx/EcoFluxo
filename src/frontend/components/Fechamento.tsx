'use client';
// Fechamento automático do consumo de ontem (D-1), no gestor (menu lateral > Relatórios) e no consultor
// (Indicadores): o backend fecha o dia às 00:05 BRT (services/fechamentoService.js) e a tela só lê o
// que já está pronto. Mostra o total do portfólio, a comparação com o dia anterior, cada edifício e os
// últimos 7 dias; o consultor vê também o fechamento dos últimos 30 dias, o mês consolidado dos
// indicadores ESG (RF12; RNF01). Recarrega sozinho quando a conexão volta ('ecofluxo:atualizar').
import { useEffect, useState } from 'react';
import type { Fechamento, Fechamentos, TotaisFechamento } from '@/lib/tipos';
import { buscarFechamentos } from '@/lib/api';
import { dataHoraBrt, fAuto, fDec } from '@/lib/formato';
import { AreaRolavel, Cabecalho, Icone, Segmentado, type NomeIcone } from './ui';
import { useIdioma } from './IdiomaProvider';

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
/** 2026-12-02 -> "ter, 02/12" */
export const rotuloDia = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return DIAS_SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()] + ', ' + String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0');
};
// Consumo pequeno (bancada): em Wh, L e g abaixo de 1 kWh, 1 m³ e 1 kg, como nos outros cartões.
const MENOR: Record<string, string> = { kWh: 'Wh', 'm³': 'L', kg: 'g', 'kg CO₂e': 'g CO₂e' };
const partes = (v: number | null, un: string): [string, string] => (v === null ? ['—', ''] : v > 0 && v < 1 && MENOR[un] ? [fAuto(v * 1000), MENOR[un]] : [fAuto(v), un]);
const num = (v: number | null, un: string) => { const [a, b] = partes(v, un); return b ? a + ' ' + b : a; };
const reais = (v: number | null) => (v === null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const custo = (t: TotaisFechamento) => (t.custoEnergia === null && t.custoAgua === null ? null : (t.custoEnergia ?? 0) + (t.custoAgua ?? 0));

/** Variação contra o dia anterior; null quando um dos dois dias não tem medição. */
function variacao(atual: number | null, anterior: number | null | undefined) {
  if (atual === null || anterior === null || anterior === undefined || anterior <= 0) return null;
  return ((atual - anterior) / anterior) * 100;
}
function Variacao({ v }: { v: number | null }) {
  const { t } = useIdioma();
  if (v === null) return <span className="fech-var">{t('sem base no dia anterior')}</span>;
  const sobe = v > 0.5, desce = v < -0.5;
  return (
    <span className={'fech-var' + (sobe ? ' fech-var--sobe' : desce ? ' fech-var--desce' : '')}>
      {sobe || desce ? <span aria-hidden="true">{sobe ? '▲ ' : '▼ '}</span> : null}{t((sobe ? '+' : '') + fDec(v, 1) + '% vs. dia anterior')}
    </span>
  );
}

function Item({ icone, rotulo, valor, un, extra }: { icone: NomeIcone; rotulo: string; valor: string; un: string; extra?: React.ReactNode }) {
  const { t } = useIdioma();
  return (
    <div className="fech-it">
      <span className="fech-ic" aria-hidden="true"><Icone n={icone} cls="sm" /></span>
      <div><small>{t(rotulo)}</small><b className="num">{t(valor)}{un ? <i> {un}</i> : null}</b>{extra}</div>
    </div>
  );
}

/** Situação da medição do dia: completa (todos os medidores leram dentro do dia) ou parcial. */
const resumo = (f: Fechamento) => {
  const n = f.edificios.length, m = f.edificios.reduce((a, e) => a + e.dispositivos, 0);
  return n + ' edifício' + (n === 1 ? '' : 's') + ' · ' + m + ' medidor' + (m === 1 ? '' : 'es') + ', todos com leitura no dia';
};
const qualidade = (f: Fechamento) => (f.completo.energia && f.completo.agua ? resumo(f) : 'Medição parcial: ' + [!f.completo.energia && 'energia', !f.completo.agua && 'água'].filter(Boolean).join(' e ') + ' sem leitura de todos os medidores');

/** Soma de um total ao longo dos dias; null se nenhum dia tem o valor. */
const somaDias = (fs: Fechamento[], campo: keyof TotaisFechamento) => (fs.every((x) => x.total[campo] === null) ? null : fs.reduce((a, x) => a + (x.total[campo] ?? 0), 0));
const DIAS_MES = 30;

/** Cabeçalho comum das tabelas do fechamento (a primeira coluna muda: Dia ou Edifício). */
function Colunas({ primeira }: { primeira: string }) {
  const { t } = useIdioma();
  return (
    <thead><tr>
      <th scope="col">{t(primeira)}</th><th scope="col" className="r">{t('Energia')}</th><th scope="col" className="r">{t('Água')}</th>
      <th scope="col" className="r">{t('Emissões (escopo 2)')}</th><th scope="col" className="r">{t('Custo estimado')}</th><th scope="col">{t('Medição')}</th>
    </tr></thead>
  );
}

function TabelaDias({ dias, total, legenda }: { dias: Fechamento[]; total?: TotaisFechamento; legenda: string }) {
  const { t } = useIdioma();
  return (
    <table className="tbl">
      <caption className="sr">{t(legenda)}</caption>
      <Colunas primeira="Dia" />
      <tbody>
        {total ? (
          <tr className="fech-total">
            <td><b>{t('Total · ' + dias.length + ' dia' + (dias.length === 1 ? '' : 's'))}</b></td>
            <td className="r num"><b>{t(num(total.energiaKwh, 'kWh'))}</b></td>
            <td className="r num"><b>{t(num(total.aguaM3, 'm³'))}</b></td>
            <td className="r num"><b>{t(num(total.emissaoKg, 'kg CO₂e'))}</b></td>
            <td className="r num"><b>{t(reais(custo(total)))}</b></td>
            <td><b>{t(dias.filter((x) => x.completo.energia && x.completo.agua).length + ' completos')}</b></td>
          </tr>
        ) : null}
        {dias.map((x) => (
          <tr key={x.dia}>
            <td>{t(rotuloDia(x.dia))}</td>
            <td className="r num">{t(num(x.total.energiaKwh, 'kWh'))}</td>
            <td className="r num">{t(num(x.total.aguaM3, 'm³'))}</td>
            <td className="r num">{t(num(x.total.emissaoKg, 'kg CO₂e'))}</td>
            <td className="r num">{t(reais(custo(x.total)))}</td>
            <td>{t(x.completo.energia && x.completo.agua ? 'Completa' : 'Parcial')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FechamentoOntem({ perfil }: { perfil: 'gestor' | 'consultor' }) {
  const { t } = useIdioma();
  const [d, setD] = useState<Fechamentos | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [aba, setAba] = useState<'edificios' | 'dias' | 'mes'>('edificios');
  // Gestor: o dia e a semana. Consultor: também o mês consolidado (30 dias) dos indicadores ESG.
  const diasBusca = perfil === 'consultor' ? DIAS_MES : 7;

  useEffect(() => {
    let vivo = true;
    const carregar = () => void buscarFechamentos(diasBusca).then((r) => { if (!vivo) return; if (r?.fechamentos) { setD(r); setFalhou(false); } else setFalhou(true); });
    carregar();
    window.addEventListener('ecofluxo:atualizar', carregar);
    return () => { vivo = false; window.removeEventListener('ecofluxo:atualizar', carregar); };
  }, [diasBusca]);

  const f = d?.fechamentos.find((x) => x.dia === d.referencia) ?? null;
  const ant = d && f ? d.fechamentos.find((x) => x.dia < f.dia) : undefined;
  const titulo = 'Fechamento de ontem' + (f ? ' · ' + rotuloDia(f.dia) : '');
  const cap = perfil === 'gestor'
    ? 'Total do dia anterior (00:00 a 24:00), fechado automaticamente à meia-noite'
    : 'Consolidado D-1 (00:00 a 24:00 BRT), fechado à meia-noite · base do relatório ESG';
  const mes = d ? d.fechamentos.slice(0, DIAS_MES) : [];
  const totalMes: TotaisFechamento | undefined = d ? {
    energiaKwh: somaDias(mes, 'energiaKwh'), aguaM3: somaDias(mes, 'aguaM3'), emissaoKg: somaDias(mes, 'emissaoKg'),
    custoEnergia: somaDias(mes, 'custoEnergia'), custoAgua: somaDias(mes, 'custoAgua'),
  } : undefined;
  const opcoes: [typeof aba, string][] = perfil === 'consultor'
    ? [['edificios', 'Por edifício'], ['dias', 'Últimos 7 dias'], ['mes', 'Últimos 30 dias']]
    : [['edificios', 'Por edifício'], ['dias', 'Últimos 7 dias']];

  return (
    <section className="card fech" aria-labelledby={'fech-tit-' + perfil}>
      <div className="chead">
        <div>
          <h3 id={'fech-tit-' + perfil}>{t(titulo)}</h3>
          <div className="cap">{t(cap)}</div>
        </div>
        {f ? <span className={'fech-q' + (f.completo.energia && f.completo.agua ? ' fech-q--ok' : '')}><Icone n={f.completo.energia && f.completo.agua ? 'check' : 'info'} cls="sm" />{t(f.completo.energia && f.completo.agua ? 'Medição completa' : 'Medição parcial')}</span> : null}
      </div>

      {!d ? (
        <div className={'empty' + (falhou ? ' empty--falha' : '')} role={falhou ? 'alert' : 'status'}>{falhou ? <><Icone n="tri" cls="sm" />{t('Não foi possível carregar o fechamento agora. Tente “Atualizar agora”.')}</> : t('Carregando o fechamento de ontem…')}</div>
      ) : !f ? (
        <div className="empty">{t('Nenhum edifício cadastrado para fechar o dia.')}</div>
      ) : (
        <>
          <div className="fech-grid">
            <Item icone="bolt" rotulo="Energia" valor={partes(f.total.energiaKwh, 'kWh')[0]} un={partes(f.total.energiaKwh, 'kWh')[1]} extra={<Variacao v={variacao(f.total.energiaKwh, ant?.total.energiaKwh)} />} />
            <Item icone="drop" rotulo="Água" valor={partes(f.total.aguaM3, 'm³')[0]} un={partes(f.total.aguaM3, 'm³')[1]} extra={<Variacao v={variacao(f.total.aguaM3, ant?.total.aguaM3)} />} />
            <Item icone="leaf" rotulo="Emissões (escopo 2)" valor={partes(f.total.emissaoKg, 'kg CO₂e')[0]} un={partes(f.total.emissaoKg, 'kg CO₂e')[1]} />
            <Item icone="gauge" rotulo="Custo estimado" valor={reais(custo(f.total))} un="" extra={<span className="fech-var">{t('energia ' + reais(f.total.custoEnergia) + ' · água ' + reais(f.total.custoAgua))}</span>} />
          </div>

          <div className="chead" style={{ marginTop: 14, marginBottom: 4 }}>
            <div className="cap">{t(qualidade(f))}</div>
            <Segmentado chave={'fech-' + perfil} valor={aba} label="Detalhe do fechamento" opcoes={opcoes} aoMudar={setAba} />
          </div>
          <AreaRolavel rotulo="Detalhe do fechamento">
            {aba === 'edificios' ? (
              <table className="tbl">
                <caption className="sr">{t('Fechamento de ontem por edifício')}</caption>
                <Colunas primeira="Edifício" />
                <tbody>
                  {f.edificios.map((e) => (
                    <tr key={e.nome}>
                      <td>{e.nome}</td>
                      <td className="r num">{t(num(e.energiaKwh, 'kWh'))}</td>
                      <td className="r num">{t(num(e.aguaM3, 'm³'))}</td>
                      <td className="r num">{t(num(e.emissaoKg, 'kg CO₂e'))}</td>
                      <td className="r num">{t(reais(custo(e)))}</td>
                      <td>{t(!e.dispositivos ? 'Sem medidores' : e.completo.energia && e.completo.agua ? 'Completa' : 'Parcial')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : aba === 'dias' ? (
              <TabelaDias dias={d.fechamentos.slice(0, 7)} legenda="Fechamento dos últimos 7 dias" />
            ) : (
              <TabelaDias dias={mes} total={totalMes} legenda="Fechamento dos últimos 30 dias, com o total do período" />
            )}
          </AreaRolavel>
          <div className="fech-rod">
            <Icone n="clock" cls="sm" />
            {t('Fechado em ' + dataHoraBrt(f.fechadoEm) + ' · próximo fechamento em ' + dataHoraBrt(d.proximoFechamento)
              + ' · emissões com ' + fDec(d.metodologia.fatorEmissaoKgKwh, 4) + ' kg CO₂e/kWh (' + d.metodologia.fonteEmissao + ')'
              + (d.persistido ? '' : ' · ainda não gravado no banco'))}
          </div>
        </>
      )}
    </section>
  );
}

/** Tela Fechamento de ontem (gestor, menu lateral > Relatórios): o fechamento D-1 de cada edifício. */
export function TelaFechamento() {
  return (
    <>
      <Cabecalho titulo="Fechamento de ontem" crumb="Fechamento de ontem" />
      <FechamentoOntem perfil="gestor" />
    </>
  );
}
