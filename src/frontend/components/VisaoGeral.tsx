'use client';
// Visão geral: tudo lido do banco (ESP32 ou MQTTX Web -> EMQX -> backend -> Supabase).
// Os blocos de alertas, mapa de ocorrências e reconhecimento vêm do motor de alertas (avisos
// informativos ficam de fora). Sem leitura no banco, os cards mostram "—" e avisos de espera.
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import type { VisaoGeral as Dados } from '@/lib/tipos';
import { casas, dur, fAuto, fDec, haQuanto } from '@/lib/formato';
import { agruparEixos, nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { statusConsumo } from '@/lib/luna';
import { motivoSemConsumo, quando, semSinal, situacaoDispositivos } from '@/lib/comunicacao';
import { Contador, GraficoEnergia, Medidor, unidadeEnergia } from './Graficos';
import { SensorAgua } from './SensorAgua';
import { AreaRolavel, EstadoIcone, Estado, Icone, LEITURA, LVL, Palavras, Rb, SIT, Segmentado, iconeDaMedicao, iconeDoTipo, type Aparencia, type NomeIcone } from './ui';
import { useIdioma } from './IdiomaProvider';

/** Leitura antiga com o dispositivo sem comunicação: mostra o último valor, sem chamá-lo de válido. */
const SEM_SINAL: Aparencia = { t: 'Sem sinal', i: 'off', cls: 'desconectado' };

/** Aviso no topo quando nenhum dispositivo está publicando (mesmo símbolo da falha de sensor). */
export function AvisoDispositivo({ ultimoContato }: { ultimoContato: string | null }) {
  const { t } = useIdioma();
  return (
    <div className="aviso-disp" role="status" title={ultimoContato ? t('Última leitura em ' + quando(ultimoContato)) : undefined}>
      <Icone n="tri" />{t('Bancada sem conexão')}
    </div>
  );
}

const SL = () => <> <span className="sl">/</span> </>;

export interface EstadoVisao {
  tabela: boolean;
  heat: '7' | '14';
  gauge: 'all' | 'crit';
  todosAlertas: boolean;
  todosAtivos: boolean;
  todasMedicoes: boolean;
}

export type Destino = 'card-alertas' | 'card-ativos' | 'card-medicoes';

export interface AcoesVisao {
  irPara: (id: Destino) => void;
  /** Central de alertas; com id, já abre a ficha daquele alerta. */
  irCentral: (id?: string) => void;
  /** Abre o formulário de aviso para os técnicos. */
  avisar: () => void;
  mudar: (p: Partial<EstadoVisao>) => void;
}

function Kpi({ dark, icone, lb, val, unit, cls, sic, stx, abrir, abrirLabel = 'Abrir' }: { dark: boolean; icone: NomeIcone; lb: ReactNode; val: ReactNode; unit: string; cls: string; sic: NomeIcone; stx: string; abrir?: () => void; abrirLabel?: string }) {
  const { t } = useIdioma();
  return (
    <section className={'card kpi' + (dark ? ' card--dark' : '')}>
      <div className="top-row">
        <span className={'rb ' + (dark ? 'rb--dark' : 'rb--line') + ' rb--sm'} aria-hidden="true"><Icone n={icone} cls="sm" /></span>
        <span className="lb">{lb}</span>
        {abrir ? <span style={{ marginLeft: 'auto' }}><Rb icone="ur" label={abrirLabel} cls={dark ? 'rb--light rb--sm' : 'rb--line rb--sm'} onClick={abrir} /></span> : null}
      </div>
      <div className="big num">{val}{unit ? <small>{t(unit)}</small> : null}</div>
      <div className={'kst ' + cls}><Icone n={sic} />{t(stx)}</div>
    </section>
  );
}

const DOW = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const nivelPonto = (c: number) => (c <= 0 ? '' : c === 1 ? 'l1' : c === 2 ? 'l3' : c === 3 ? 'l2' : 'l4');
const MAX_MEDICOES = 20;

/** Últimos n dias (AAAA-MM-DD, hora local), para o mapa vazio antes da resposta do banco. */
function ultimosDias(n: number) {
  const r: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    r.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
  }
  return r;
}

/** Sem backend ou sem banco, o painel recebe os dados vazios e mostra só "—" e os avisos de espera. */
export function VisaoGeral({ d, edificio, e: est, acoes, gatilho, versao = 0, aviso }: { d: Dados; edificio: string; e: EstadoVisao; acoes: AcoesVisao; gatilho: number; versao?: number; aviso?: (m: string) => void }) {
  const { t } = useIdioma();
  const scope = edificio;
  const en = d.energia, wa = d.agua, al = d.alertas, di = d.disponibilidade;
  const aguaL = !!wa && wa.total < 1;
  const me = motivoSemConsumo(d.diagnostico?.energia, 'energia'), ma = motivoSemConsumo(d.diagnostico?.agua, 'água');
  const falhaE = !en && !!d.diagnostico?.energia.falhas, falhaA = !wa && !!d.diagnostico?.agua.falhas;
  const se = en ? statusConsumo(en, 'energia') : (['warn', falhaE ? 'tri' : 'info', me.curto] as const);
  const sa = wa ? statusConsumo(wa, 'água') : (['warn', falhaA ? 'tri' : 'info', ma.curto] as const);
  const sit = situacaoDispositivos(d.dispositivos);
  const dispDe = (codigo: string) => d.dispositivos.find((x) => x.codigo === codigo);
  const valorAgua = wa ? (aguaL ? wa.total * 1000 : wa.total) : 0;
  // Bancada: consumo pequeno, mostrado em Wh enquanto o total for menor que 1 kWh.
  const energiaWh = !!en && en.total < 1;
  const valorEnergia = en ? (energiaWh ? en.total * 1000 : en.total) : 0;
  const unGrafico = en ? unidadeEnergia(en) : 'kWh';

  const rec = al.lista, mostra = est.todosAlertas ? rec : rec.slice(0, 3);

  const nd = Number(est.heat);
  const mapa = d.mapa.linhas.length ? d.mapa : { dias: ultimosDias(14), linhas: [{ site: edificio, contagens: new Array(14).fill(0) as number[] }] };
  const dias = mapa.dias.slice(-nd);
  let k = 0;

  const gl = est.gauge === 'crit' ? d.reconhecimento.criticos : d.reconhecimento.todos, pct = gl.total ? (gl.reconhecidos / gl.total) * 100 : 0;
  const att = est.todosAtivos ? d.ativosAtencao : d.ativosAtencao.slice(0, 5);
  // Eixos X, Y e Z da vibração vão na linha da vibração RMS (uma linha em vez de quatro).
  const agrupadas = agruparEixos(d.medicoes).sort((a, b) => {
    const av = a.medicao.startsWith('vibracao_'), bv = b.medicao.startsWith('vibracao_');
    return Number(av) - Number(bv);
  });
  const medicoes = est.todasMedicoes ? agrupadas : agrupadas.slice(0, MAX_MEDICOES);

  return (
    <>
      <div className="phead">
        <div>
          <h2><Palavras texto="Visão geral do portfólio" /></h2>
          <div className="crumb">{t('Portfólio')}<SL />{t('Sudeste')}<SL />{scope}</div>
        </div>
        <div className="actions">
          <button className="btn btn--cta" onClick={acoes.avisar}>{t('Avisar técnicos')}</button>
        </div>
      </div>

      {sit.todosDesligados ? <AvisoDispositivo ultimoContato={sit.ultimoContato} /> : null}

      <div className="grid g4">
        <Kpi dark icone="bolt" lb={<>{t('Energia nas')}<br />{t('últimas 24 h')}</>} val={en ? <Contador valor={valorEnergia} dec={casas(valorEnergia)} texto={fAuto(valorEnergia)} gatilho={gatilho} /> : t('—')} unit={en ? (energiaWh ? 'Wh' : 'kWh') : ''} cls={se[0]} sic={se[1]} stx={se[2]} />
        <Kpi dark={false} icone="drop" lb={<>{t('Água nas')}<br />{t('últimas 24 h')}</>} val={wa ? <Contador valor={valorAgua} dec={casas(valorAgua)} texto={fAuto(valorAgua)} gatilho={gatilho} /> : t('—')} unit={wa ? (aguaL ? 'L' : 'm³') : ''} cls={sa[0]} sic={sa[1]} stx={sa[2]} />
        <Kpi
          dark={false} icone="bell" lb={<>{t('Alertas')}<br />{t('abertos')}</>}
          val={al.abertos ? <Contador valor={al.abertos} texto={String(al.abertos)} gatilho={gatilho} /> : t('—')}
          unit=""
          cls={al.criticos ? 'crit' : 'ok'} sic={al.criticos ? 'oct' : al.abertos ? 'check' : 'info'}
          stx={al.abertos ? al.criticos + ' crítico' + (al.criticos === 1 ? '' : 's') + ' · ' + (al.atencao ?? al.abertos - al.criticos) + ' em atenção' : 'Nenhum alerta aberto'}
          abrir={() => acoes.irCentral()} abrirLabel="Abrir a Central de alertas"
        />
        <Kpi
          dark={false} icone="gauge" lb={<>{t('Disponibilidade')}<br />{t('dos ativos')}</>}
          val={di.percentual === null ? t('—') : <Contador valor={Number(di.percentual.toFixed(1))} dec={1} texto={fDec(di.percentual, 1)} gatilho={gatilho} />}
          unit={di.percentual === null ? '' : '%'}
          cls={di.percentual === null || di.foraDoNormal ? 'warn' : 'ok'}
          sic={di.percentual === null ? 'info' : di.foraDoNormal ? 'tri' : 'check'}
          stx={di.percentual === null ? 'Nenhum ativo cadastrado' : di.foraDoNormal + ' ativo' + (di.foraDoNormal === 1 ? '' : 's') + ' fora do normal'}
          abrir={() => acoes.irPara('card-ativos')} abrirLabel="Ver ativos que precisam de atenção"
        />
      </div>

      <SensorAgua perfil="gestor" versao={versao} aviso={aviso} />

      <div className="grid g21">
        <section className="card" aria-labelledby="vg-energia-t">
          <div className="chead" style={{ marginBottom: 6 }}>
            <div>
              <h3 id="vg-energia-t">{t('Consumo de energia nas últimas 24 h')}</h3>
              <div className="cap">{t(unGrafico + ' por hora · ' + scope + (en ? ' · pico às ' + en.pico.rotulo : ''))}</div>
            </div>
            <Segmentado chave="tbl" valor={est.tabela ? '1' : '0'} label="Forma de exibição" opcoes={[['0', 'Gráfico'], ['1', 'Tabela']]} aoMudar={(v) => acoes.mudar({ tabela: v === '1' })} />
          </div>
          {en ? (
            <>
              {est.tabela ? null : <div className="lgl"><span><i />{t('Hoje')}</span><span><i className="prev" />{t('24 h anteriores')}</span></div>}
              <GraficoEnergia e={en} tabela={est.tabela} />
            </>
          ) : (
            <div className={'empty' + (falhaE ? ' empty--falha' : '')}>{falhaE ? <Icone n="tri" cls="sm" /> : null}{t(me.longo)}</div>
          )}
        </section>
        <section className="card" id="card-alertas" aria-labelledby="vg-alertas-t" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="chead"><h3 id="vg-alertas-t">{t('Alertas recentes')}</h3><Rb icone="ur" label="Abrir a Central de alertas" cls="rb--line" onClick={() => acoes.irCentral()} /></div>
          <ul className="plist" id="vg-alertas-lista" style={est.todosAlertas ? { maxHeight: 420, overflow: 'auto' } : undefined}>
            {mostra.length ? mostra.map((a) => (
              // Botão nativo com o título e a linha de situação: abre a ficha na Central (teclado e leitor de tela).
              <li key={a.id}>
                <span className={'av lv-' + a.nivel} aria-hidden="true"><Icone n={LVL[a.nivel].i} /></span>
                <div className="t">
                  <button type="button" className="btn-texto btn-texto--bloco" onClick={() => acoes.irCentral(a.id)}>
                    <b>{t(a.titulo)}</b>
                    <small>{t(t(LVL[a.nivel].t) + ' · ' + a.site + ' · ' + t(SIT[a.situacao]) + ' · há ' + dur(a.haMin))}</small>
                  </button>
                </div>
              </li>
            )) : (
              <li><div className="t"><small>{t('Nenhum alerta aberto.')}</small></div></li>
            )}
          </ul>
          {rec.length > 3 ? (
            <button type="button" className="btn-texto red-link" aria-expanded={est.todosAlertas} aria-controls="vg-alertas-lista" style={{ marginTop: 'auto', paddingTop: 14 }} onClick={() => acoes.mudar({ todosAlertas: !est.todosAlertas })}>
              {t(est.todosAlertas ? 'Mostrar só os recentes ↑' : 'Ver todos os alertas →')}
            </button>
          ) : null}
        </section>
      </div>

      <div className="grid g21">
        <section className="card" aria-labelledby="vg-mapa-t">
          <div className="chead">
            <div><h3 id="vg-mapa-t">{t('Mapa de ocorrências')}</h3><div className="cap">{t('Alertas por edifício e por dia')}</div></div>
            <div className="r">
              <label className="sr" htmlFor="f-heat">{t('Janela do mapa')}</label>
              <select className="sel sel--line" id="f-heat" value={est.heat} onChange={(ev) => acoes.mudar({ heat: ev.target.value as '7' | '14' })}>
                <option value="7">{t('Semanal')}</option>
                <option value="14">{t('Quinzenal')}</option>
              </select>
            </div>
          </div>
          <div className="legend" style={{ gridTemplateColumns: 'repeat(4,auto)', justifyContent: 'start', marginBottom: 14 }}>
            <span><i style={{ background: 'var(--aqua-bright)' }} />{t('1 ocorrência')}</span>
            <span><i style={{ background: 'var(--aqua)' }} />2</span>
            <span><i style={{ background: 'var(--base)' }} />3</span>
            <span><i style={{ background: 'var(--deep)' }} />{t('4 ou mais')}</span>
          </div>
          <div className="heat" style={{ '--cols': nd } as CSSProperties}>
            {mapa.linhas.map((l) => (
              <Fragment key={l.site}>
                <div className="rl on">{l.site}</div>
                {l.contagens.slice(-nd).map((c, j) => {
                  const p = dias[j].split('-');
                  return (
                    <span
                      key={j}
                      className={'dot ' + nivelPonto(c)}
                      style={{ '--d': k++ } as CSSProperties}
                      role="img"
                      aria-label={t(l.site + ', ' + p[2] + '/' + p[1] + '/' + p[0] + ': ' + c + ' ocorrência(s)')}
                      data-tip={t(l.site + ' · ' + p[2] + '/' + p[1] + ' · ' + (c ? c + ' ocorrência' + (c > 1 ? 's' : '') : 'sem ocorrências'))}
                    />
                  );
                })}
              </Fragment>
            ))}
            <div />
            {dias.map((s, j) => <div className="cl" key={s}>{t(j === nd - 1 ? 'Hoje' : DOW[new Date(s + 'T12:00:00').getDay()])}</div>)}
          </div>
        </section>
        <section className="card" aria-labelledby="vg-rec-t" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="chead" style={{ marginBottom: 8 }}>
            <h3 id="vg-rec-t">{t('Reconhecimento')}</h3>
            <Segmentado chave="gauge" valor={est.gauge} label="Escopo do indicador" opcoes={[['all', 'Todos'], ['crit', 'Críticos']]} aoMudar={(v) => acoes.mudar({ gauge: v })} />
          </div>
          <Medidor pct={pct} big={gl.total ? Math.round(pct) + '%' : '—'} sub={gl.total ? 'dos alertas ativos' : 'sem alertas ativos'} />
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, border: '1px solid var(--line)', borderRadius: 18, padding: '10px 12px' }}>
            <span className="cap">{t(gl.reconhecidos + ' de ' + gl.total + ' reconhecidos')}</span>
            <span className="tag">{t(gl.total - gl.reconhecidos + ' aguardando')}</span>
          </div>
        </section>
      </div>

      <section className="card" id="card-ativos" aria-labelledby="vg-ativos-t">
        <div className="chead">
          <h3 id="vg-ativos-t">{t('Ativos que precisam de atenção')}</h3>
          {d.ativosAtencao.length > 5 ? (
            <button className="btn btn--line btn--sm" aria-expanded={est.todosAtivos} onClick={() => acoes.mudar({ todosAtivos: !est.todosAtivos })}>
              {est.todosAtivos ? t('Mostrar os 5 primeiros') : <>{t('Ver todos os ativos ')}<Icone n="arrowR" cls="sm" /></>}
            </button>
          ) : (
            <span className="cap">{t('Atualizado a cada leitura da bancada')}</span>
          )}
        </div>
        <AreaRolavel rotuloId="vg-ativos-t">
          <table className="tbl" aria-labelledby="vg-ativos-t">
            <thead><tr><th scope="col">{t('Ativo')}</th><th scope="col">{t('Edifício')}</th><th scope="col" className="r">{t('Leitura')}</th><th scope="col">{t('Saúde')}</th><th scope="col">{t('Status')}</th></tr></thead>
            <tbody>
              {att.length ? att.map((a, i) => (
                <tr key={a.id} style={{ '--r': i } as CSSProperties}>
                  <td>
                    <div className="who">
                      <span className="av" aria-hidden="true"><Icone n={iconeDoTipo(a.tipo)} /></span>
                      <div><b>{a.nome}{a.hvac ? <span className="chip chip--esc chip--mini" title={t('Climatização tem prioridade')}>{t('HVAC')}</span> : null}</b><small>{a.codigo + ' · ' + (a.local || a.tipo)}</small></div>
                    </div>
                  </td>
                  <td>{a.site}</td>
                  <td className="r num">{t(a.leitura ? valorLeitura(a.leitura) : 'Sem dado')}</td>
                  <td>
                    {a.saude === null ? <span className="cap">{t('Sem leitura em 24 h')}</span> : (
                      <div className={'hbar ' + (a.estado === 'critico' ? 'crit' : a.estado === 'atencao' ? 'warn' : '')} title={t('Leituras válidas nas últimas 24 h')}>
                        <span><i style={{ width: a.saude + '%' }} /></span><b>{a.saude}%</b>
                      </div>
                    )}
                  </td>
                  <td><EstadoIcone nivel={a.estado} /></td>
                </tr>
              )) : (
                <tr><td colSpan={5}><div className="empty">{t(d.totais.ativos ? 'Todos os ativos estão normais.' : 'Nenhum ativo cadastrado.')}</div></td></tr>
              )}
            </tbody>
          </table>
        </AreaRolavel>
      </section>

      <section className="card" id="card-medicoes" aria-labelledby="vg-med-t">
        <div className="chead">
          <div><h3 id="vg-med-t">{t('Medições recebidas')}</h3><div className="cap">{t('Última leitura de cada medição')}</div></div>
          {agrupadas.length > MAX_MEDICOES ? (
            <button className="btn btn--line btn--sm" aria-expanded={est.todasMedicoes} onClick={() => acoes.mudar({ todasMedicoes: !est.todasMedicoes })}>
              {est.todasMedicoes ? t('Mostrar menos') : <>{t('Ver todas ')}<Icone n="arrowR" cls="sm" /></>}
            </button>
          ) : null}
        </div>
        <AreaRolavel rotuloId="vg-med-t">
          <table className="tbl" aria-labelledby="vg-med-t">
            <thead><tr><th scope="col">{t('Medição')}</th><th scope="col">{t('Dispositivo')}</th><th scope="col" className="r">{t('Valor')}</th><th scope="col">{t('Recebida')}</th><th scope="col">{t('Status')}</th></tr></thead>
            <tbody>
              {medicoes.length ? medicoes.map((l, i) => (
                <tr key={l.id} style={{ '--r': i } as CSSProperties}>
                  <td>
                    <div className="who">
                      <span className="av" aria-hidden="true"><Icone n={iconeDaMedicao(l.medicao)} /></span>
                      <div><b>{t(nomeMedicao(l.medicao))}</b><small>{l.sensor}{l.eixos ? t(' · eixos ' + l.eixos + ' ' + l.unidade) : ''}</small></div>
                    </div>
                  </td>
                  <td>{l.dispositivo}</td>
                  <td className="r num">{t(valorLeitura(l))}</td>
                  <td>{t(haQuanto(l.em))}</td>
                  <td title={t('Última leitura: ' + t(LEITURA[l.status].t))}><Estado a={semSinal(l.em, dispDe(l.dispositivo), d.ciclosSemLeitura, d.atualizadoEm) ? SEM_SINAL : LEITURA[l.status]} /></td>
                </tr>
              )) : (
                <tr><td colSpan={5}><div className="empty">{t('Aguardando a primeira leitura da bancada.')}</div></td></tr>
              )}
            </tbody>
          </table>
        </AreaRolavel>
      </section>
    </>
  );
}
