'use client';
// Comparar edifícios (consultor(a) ESG e gestor(a) de facilities): consumo de energia e de água de
// cada edifício no período, só com leituras válidas (mesma regra do painel). Recarrega com leitura
// nova e com "Atualizar agora" (versao), sem apagar a tela enquanto busca.
import { useEffect, useState, type CSSProperties } from 'react';
import type { Comparacao, EdificioComparado } from '@/lib/tipos';
import { buscarComparacao } from '@/lib/api';
import { fAuto, fDec } from '@/lib/formato';
import { Cabecalho, Icone, Segmentado } from './ui';

type Ind = 'energia' | 'agua';
type Periodo = '7' | '30';

const UN: Record<Ind, string> = { energia: 'kWh', agua: 'm³' };
const valorDe = (e: EdificioComparado, i: Ind) => (i === 'energia' ? e.energiaKwh : e.aguaM3);
/** Valores pequenos da bancada com 2 algarismos significativos; os demais como no painel. */
const fmt = (v: number | null) => (v === null ? '—' : Math.abs(v) > 0 && Math.abs(v) < 0.01 ? v.toLocaleString('pt-BR', { maximumSignificantDigits: 2 }) : fAuto(v));

export function TelaComparar({ versao = 0 }: { versao?: number }) {
  const [ind, setInd] = useState<Ind>('energia');
  const [periodo, setPeriodo] = useState<Periodo>('30');
  const [d, setD] = useState<Comparacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);

  // Troca de período mostra "Calculando…"; recarga por leitura nova mantém os números na tela.
  useEffect(() => { setCarregando(true); setD(null); }, [periodo]);
  useEffect(() => {
    let vivo = true;
    void buscarComparacao(periodo).then((r) => {
      if (!vivo) return;
      if (r) { setD(r); setFalhou(false); } else setFalhou(true);
      setCarregando(false);
    });
    return () => { vivo = false; };
  }, [periodo, versao]);

  const eds = d?.edificios ?? [];
  const comLeitura = eds.filter((e) => valorDe(e, ind) !== null);
  const valores = comLeitura.map((e) => valorDe(e, ind) as number);
  const total = valores.reduce((a, b) => a + b, 0);
  const media = valores.length ? total / valores.length : 0;
  const menor = comLeitura.reduce<EdificioComparado | null>((m, e) => (!m || (valorDe(e, ind) as number) < (valorDe(m, ind) as number) ? e : m), null);
  const maior = comLeitura.reduce<EdificioComparado | null>((m, e) => (!m || (valorDe(e, ind) as number) > (valorDe(m, ind) as number) ? e : m), null);
  const maximo = Math.max(...valores, 0) * 1.12 || 1;
  const vMenor = menor ? (valorDe(menor, ind) as number) : null;
  const dif = vMenor !== null && media && comLeitura.length > 1 ? ((vMenor - media) / media) * 100 : null;
  const un = UN[ind], nomeInd = ind === 'energia' ? 'Consumo de energia' : 'Consumo de água';
  const periodoTxt = periodo === '7' ? 'Últimos 7 dias' : 'Últimos 30 dias';

  return (
    <>
      <Cabecalho
        titulo="Comparar edifícios" crumb={'Comparar edifícios · ' + eds.length + ' edifício' + (eds.length === 1 ? '' : 's')}
        acoes={
          <>
            <Segmentado chave="cmp-ind" valor={ind} label="Indicador" opcoes={[['energia', 'Energia'], ['agua', 'Água']]} aoMudar={setInd} />
            <label className="sr" htmlFor="cmp-per">Período</label>
            <select className="sel" id="cmp-per" value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)}>
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
            </select>
          </>
        }
      />

      {!carregando && falhou && !d ? (
        <div className="aviso-disp" role="alert"><Icone n="tri" />Não foi possível carregar a comparação agora. Tente "Atualizar agora".</div>
      ) : !carregando && eds.length === 1 ? (
        <div className="aviso-disp" role="status"><Icone n="tri" />Apenas um edifício cadastrado para comparar</div>
      ) : null}

      <div className="grid g21">
        <section className="card" aria-label={nomeInd + ' por edifício'}>
          <div className="chead"><div><h3>{nomeInd} por edifício</h3><div className="cap">{un + ' · ' + periodoTxt}</div></div></div>
          {carregando ? <div className="empty">Calculando o consumo de cada edifício…</div> : comLeitura.length ? (
            <div className="evo" style={{ display: 'grid', gridTemplateColumns: 'minmax(150px,200px) minmax(0,1fr)', gap: 18, minHeight: 320 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="pill" style={{ alignSelf: 'flex-start' }}>Menor consumo</span>
                <div className="big num">{fmt(vMenor)}<small>{un}</small></div>
                <div className="cap">{menor?.nome}<br />{comLeitura.length > 1 ? 'o menor consumo do grupo' : 'único edifício com leituras'}</div>
                {dif !== null ? (
                  <div style={{ marginTop: 'auto' }}>
                    <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-.03em', color: 'var(--aqua)' }}>{(dif < 0 ? '−' : '+') + fDec(Math.abs(dif), 1)}%</div>
                    <div className="cap">em relação à média</div>
                  </div>
                ) : null}
                <div className="legend" style={{ gridTemplateColumns: 'auto auto', marginTop: dif !== null ? 0 : 'auto' }}>
                  <span><i style={{ background: 'var(--aqua)' }} />Menor</span><span><i style={{ background: 'var(--deep)' }} />Maior</span>
                  <span><i style={{ background: 'var(--base)' }} />Demais</span><span><i style={{ background: 'var(--soft-2)' }} />Sem leitura</span>
                </div>
              </div>
              <div style={{ minHeight: 300 }}>
                <div className="vbars" role="img" aria-label={nomeInd + ' por edifício; menor: ' + menor?.nome} style={{ '--gap': '14px', '--br': '30px' } as CSSProperties}>
                  {eds.map((e, i) => {
                    const v = valorDe(e, ind);
                    const h = v === null ? 34 : Math.max(16, (v / maximo) * 100);
                    const cor = e === menor ? 'var(--aqua)' : e === maior && comLeitura.length > 1 ? 'var(--deep)' : 'var(--base)';
                    return (
                      <div className="vb" key={e.nome} style={{ '--d': i } as CSSProperties} data-tip={e.nome + ' · ' + (v === null ? 'sem leitura no período' : fmt(v) + ' ' + un)}>
                        <div className="col">
                          <div className={'b' + (v === null ? ' none' : '')} style={{ height: h.toFixed(1) + '%', '--c': cor } as CSSProperties} />
                          <span className="lab" style={{ bottom: 'calc(' + h.toFixed(1) + '% - 40px)' }}>
                            {v === null ? 'Sem leitura' : <>{comLeitura.length > 1 ? <Icone n={v >= media ? 'ur' : 'dl'} /> : null}{fmt(v) + ' ' + un}</>}
                          </span>
                        </div>
                        <span className="xl">{e.nome}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="empty">{eds.length ? 'Nenhuma leitura de ' + (ind === 'energia' ? 'energia' : 'água') + ' válida no período.' : 'Nenhum edifício cadastrado.'}</div>
          )}
        </section>

        <section className="card" aria-label="Critérios de comparação" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="chead" style={{ margin: 0 }}><h3>Critérios</h3><span className="tag"><Icone n="check" cls="xs" />3 de 3</span></div>
          {([['Mesmo período', periodoTxt], ['Mesma unidade', ind === 'energia' ? 'Energia em kWh' : 'Água em m³'], ['Só leituras válidas', 'Falhas de sensor ficam de fora']] as const).map(([a, b]) => (
            <div key={a} style={{ display: 'flex', gap: 12, alignItems: 'center', background: 'var(--soft)', borderRadius: 18, padding: 12 }}>
              <span className="av" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}><Icone n="check" /></span>
              <div><b style={{ fontWeight: 500, display: 'block' }}>{a}</b><span className="cap">{b}</span></div>
            </div>
          ))}
        </section>
      </div>

      <section className="card" aria-label="Tabela de comparação">
        <div className="chead"><h3>Comparação entre edifícios</h3><span className="cap">{periodoTxt}</span></div>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Edifício</th><th className="r">Energia (kWh)</th><th className="r">Água (m³)</th></tr></thead>
            <tbody>
              {eds.length ? eds.map((e, i) => (
                <tr key={e.nome} style={{ '--r': i } as CSSProperties}>
                  <td><div className="who"><span className="av"><Icone n="building" /></span><b>{e.nome}</b></div></td>
                  <td className="r num">{fmt(e.energiaKwh)}</td>
                  <td className="r num">{fmt(e.aguaM3)}</td>
                </tr>
              )) : <tr><td colSpan={3}><div className="empty">{carregando ? 'Carregando…' : 'Nenhum edifício cadastrado.'}</div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
