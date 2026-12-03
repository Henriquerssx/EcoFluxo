'use client';
// Fechamento automático do consumo de ontem (D-1), no gestor (Visão geral) e no consultor
// (Indicadores): o backend fecha o dia às 00:05 BRT (services/fechamentoService.js) e a tela só lê o
// que já está pronto. Mostra o total do portfólio, a comparação com o dia anterior, cada edifício e os
// últimos 7 dias. Recarrega sozinho quando a conexão volta ('ecofluxo:atualizar').
import { useEffect, useState } from 'react';
import type { Fechamento, Fechamentos, TotaisFechamento } from '@/lib/tipos';
import { buscarFechamentos } from '@/lib/api';
import { dataHoraBrt, fAuto, fDec } from '@/lib/formato';
import { Icone, Segmentado, type NomeIcone } from './ui';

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
  if (v === null) return <span className="fech-var">sem base no dia anterior</span>;
  const sobe = v > 0.5, desce = v < -0.5;
  return (
    <span className={'fech-var' + (sobe ? ' fech-var--sobe' : desce ? ' fech-var--desce' : '')}>
      {(sobe ? '▲ ' : desce ? '▼ ' : '') + (sobe ? '+' : '') + fDec(v, 1) + '% vs. dia anterior'}
    </span>
  );
}

function Item({ icone, rotulo, valor, un, extra }: { icone: NomeIcone; rotulo: string; valor: string; un: string; extra?: React.ReactNode }) {
  return (
    <div className="fech-it">
      <span className="fech-ic" aria-hidden="true"><Icone n={icone} cls="sm" /></span>
      <div><small>{rotulo}</small><b className="num">{valor}{un ? <i> {un}</i> : null}</b>{extra}</div>
    </div>
  );
}

/** Situação da medição do dia: completa (todos os medidores leram dentro do dia) ou parcial. */
const resumo = (f: Fechamento) => {
  const n = f.edificios.length, m = f.edificios.reduce((a, e) => a + e.dispositivos, 0);
  return n + ' edifício' + (n === 1 ? '' : 's') + ' · ' + m + ' medidor' + (m === 1 ? '' : 'es') + ', todos com leitura no dia';
};
const qualidade = (f: Fechamento) => (f.completo.energia && f.completo.agua ? resumo(f) : 'Medição parcial: ' + [!f.completo.energia && 'energia', !f.completo.agua && 'água'].filter(Boolean).join(' e ') + ' sem leitura de todos os medidores');

export function FechamentoOntem({ perfil }: { perfil: 'gestor' | 'consultor' }) {
  const [d, setD] = useState<Fechamentos | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [aba, setAba] = useState<'edificios' | 'dias'>('edificios');

  useEffect(() => {
    let vivo = true;
    const carregar = () => void buscarFechamentos(7).then((r) => { if (!vivo) return; if (r?.fechamentos) { setD(r); setFalhou(false); } else setFalhou(true); });
    carregar();
    window.addEventListener('ecofluxo:atualizar', carregar);
    return () => { vivo = false; window.removeEventListener('ecofluxo:atualizar', carregar); };
  }, []);

  const f = d?.fechamentos.find((x) => x.dia === d.referencia) ?? null;
  const ant = d && f ? d.fechamentos.find((x) => x.dia < f.dia) : undefined;
  const titulo = 'Fechamento de ontem' + (f ? ' · ' + rotuloDia(f.dia) : '');
  const cap = perfil === 'gestor'
    ? 'Total do dia anterior (00:00 a 24:00), fechado automaticamente à meia-noite'
    : 'Base do relatório ESG do dia: consumo, emissões de escopo 2 e custo estimado';

  return (
    <section className="card fech" aria-label="Fechamento do consumo de ontem">
      <div className="chead">
        <div>
          <h3>{titulo}</h3>
          <div className="cap">{cap}</div>
        </div>
        {f ? <span className={'fech-q' + (f.completo.energia && f.completo.agua ? ' fech-q--ok' : '')}><Icone n={f.completo.energia && f.completo.agua ? 'check' : 'info'} cls="sm" />{f.completo.energia && f.completo.agua ? 'Medição completa' : 'Medição parcial'}</span> : null}
      </div>

      {!d ? (
        <div className={'empty' + (falhou ? ' empty--falha' : '')}>{falhou ? <><Icone n="tri" cls="sm" />Não foi possível carregar o fechamento agora.</> : 'Carregando o fechamento de ontem…'}</div>
      ) : !f ? (
        <div className="empty">Nenhum edifício cadastrado para fechar o dia.</div>
      ) : (
        <>
          <div className="fech-grid">
            <Item icone="bolt" rotulo="Energia" valor={partes(f.total.energiaKwh, 'kWh')[0]} un={partes(f.total.energiaKwh, 'kWh')[1]} extra={<Variacao v={variacao(f.total.energiaKwh, ant?.total.energiaKwh)} />} />
            <Item icone="drop" rotulo="Água" valor={partes(f.total.aguaM3, 'm³')[0]} un={partes(f.total.aguaM3, 'm³')[1]} extra={<Variacao v={variacao(f.total.aguaM3, ant?.total.aguaM3)} />} />
            <Item icone="leaf" rotulo="Emissões (escopo 2)" valor={partes(f.total.emissaoKg, 'kg CO₂e')[0]} un={partes(f.total.emissaoKg, 'kg CO₂e')[1]} />
            <Item icone="gauge" rotulo="Custo estimado" valor={reais(custo(f.total))} un="" extra={<span className="fech-var">energia {reais(f.total.custoEnergia)} · água {reais(f.total.custoAgua)}</span>} />
          </div>

          <div className="chead" style={{ marginTop: 14, marginBottom: 4 }}>
            <div className="cap">{qualidade(f)}</div>
            <Segmentado chave={'fech-' + perfil} valor={aba} label="Detalhe do fechamento" opcoes={[['edificios', 'Por edifício'], ['dias', 'Últimos 7 dias']]} aoMudar={setAba} />
          </div>
          <div className="tw">
            {aba === 'edificios' ? (
              <table className="tbl">
                <thead><tr><th>Edifício</th><th className="r">Energia</th><th className="r">Água</th><th className="r">Emissões</th><th className="r">Custo estimado</th><th>Medição</th></tr></thead>
                <tbody>
                  {f.edificios.map((e) => (
                    <tr key={e.nome}>
                      <td>{e.nome}</td>
                      <td className="r num">{num(e.energiaKwh, 'kWh')}</td>
                      <td className="r num">{num(e.aguaM3, 'm³')}</td>
                      <td className="r num">{num(e.emissaoKg, 'kg')}</td>
                      <td className="r num">{reais(custo(e))}</td>
                      <td>{!e.dispositivos ? 'Sem medidores' : e.completo.energia && e.completo.agua ? 'Completa' : 'Parcial'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="tbl">
                <thead><tr><th>Dia</th><th className="r">Energia</th><th className="r">Água</th><th className="r">Emissões</th><th className="r">Custo estimado</th><th>Medição</th></tr></thead>
                <tbody>
                  {d.fechamentos.map((x) => (
                    <tr key={x.dia}>
                      <td>{rotuloDia(x.dia)}</td>
                      <td className="r num">{num(x.total.energiaKwh, 'kWh')}</td>
                      <td className="r num">{num(x.total.aguaM3, 'm³')}</td>
                      <td className="r num">{num(x.total.emissaoKg, 'kg')}</td>
                      <td className="r num">{reais(custo(x.total))}</td>
                      <td>{x.completo.energia && x.completo.agua ? 'Completa' : 'Parcial'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="fech-rod">
            <Icone n="clock" cls="sm" />
            {'Fechado em ' + dataHoraBrt(f.fechadoEm) + ' · próximo fechamento em ' + dataHoraBrt(d.proximoFechamento)
              + ' · emissões com ' + fDec(d.metodologia.fatorEmissaoKgKwh, 4) + ' kg CO₂e/kWh (' + d.metodologia.fonteEmissao + ')'
              + (d.persistido ? '' : ' · ainda não gravado no banco')}
          </div>
        </>
      )}
    </section>
  );
}
