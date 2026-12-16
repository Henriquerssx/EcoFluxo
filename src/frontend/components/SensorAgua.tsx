'use client';
// Medidor de água (#218), no gestor (Visão geral) e no consultor (Indicadores). A plataforma identifica
// o sensor a cada leitura (YF-S201 invasivo ou TUF-2000M ultrassônico, backend models/sensoresAgua.js)
// e esta tela muda junto: o TUF-2000M mostra a vazão nos dois sentidos, a velocidade do fluxo, a
// qualidade do sinal e o totalizador do medidor; o YF-S201 continua como antes (vazão, volume do ciclo
// e acumulado do ESP32). Quando o sensor não é reconhecido, a gestão responde qual está instalado e as
// leituras guardadas entram na plataforma. Recarrega com a versão do painel (leitura nova) e ao
// reconectar ('ecofluxo:atualizar').
import { useEffect, useState, type CSSProperties } from 'react';
import type { DispositivoAgua, LeituraSensorAgua, PendenciaSensorAgua, PerfilSensorAgua, PerfilSensorAguaId, SensoresAgua } from '@/lib/tipos';
import { buscarSensoresAgua, informarSensorAgua } from '@/lib/api';
import { fAuto, fDec, haQuanto } from '@/lib/formato';
import { nomeMedicao, unidadeTela } from '@/lib/medicoes';
import { Icone, type NomeIcone } from './ui';
import { useIdioma } from './IdiomaProvider';

const POR: Record<string, string> = {
  sensor_id: 'identificado pelo sensor_id da leitura',
  assinatura: 'identificado pelas medições e unidades da leitura',
  usuario: 'informado pela gestão',
};
const TIPO: Record<string, string> = { invasivo: 'Invasivo', ultrassonico: 'Ultrassônico' };
const LMIN_POR_M3H = 1000 / 60;
const CICLO_S = 10;   // ciclo de medição da bancada (firmware: INTERVALO_MS)
/** Volume do ciclo (em L) como vazão média do ciclo, em L/min. */
const mediaLmin = (litros: number) => (litros / CICLO_S) * 60;

const falhou = (l?: LeituraSensorAgua) => l?.status === 'STATUS_SENSOR_FAULT';
const valor = (l: LeituraSensorAgua | undefined, dec?: number) => (!l ? '—' : falhou(l) ? 'falha' : dec === undefined ? fAuto(l.valor) : fDec(l.valor, dec));

function Bloco({ icone, rotulo, l, dec, un, extra, aviso, unAbaixo }: { icone: NomeIcone; rotulo: string; l?: LeituraSensorAgua; dec?: number; un?: string; extra?: React.ReactNode; aviso?: boolean; unAbaixo?: boolean }) {
  const { t } = useIdioma();
  const f = falhou(l);
  const texto = t(valor(l, dec));
  const unidade = l && !f ? un ?? unidadeTela(l.unidade) : '';
  // Tamanho em caracteres (a unidade tem 62% da fonte do número): a fonte acompanha a largura do bloco.
  // Com a unidade na linha de baixo (vazão em m³/h, velocidade em m/s), conta só o número.
  const tamanho = texto.length + (unidade && !unAbaixo ? (unidade.length + 1) * 0.62 : 0);
  return (
    <div className={'agua-it' + (f || aviso ? ' agua-it--warn' : '')}>
      <span className="agua-ic" aria-hidden="true"><Icone n={f ? 'tri' : icone} cls="sm" /></span>
      <div>
        <small>{t(rotulo)}</small>
        <b className="num agua-num" style={{ '--n': tamanho } as CSSProperties}>{texto}{unidade && !unAbaixo ? <i>{'\u00a0' + unidade}</i> : null}</b>
        {unidade && unAbaixo ? <i className="num agua-un">{unidade}</i> : null}
        {f ? <span className="agua-sub">{t('leitura com falha, fora dos totais')}</span> : extra}
      </div>
    </div>
  );
}

/** Qualidade do sinal do TUF-2000M (0 a 99): barra com a marca do mínimo confiável (60). */
function Qualidade({ l, minimo }: { l?: LeituraSensorAgua; minimo: number }) {
  const { t } = useIdioma();
  const f = falhou(l), v = l && !f ? Math.max(0, Math.min(99, l.valor)) : null;
  const baixa = v !== null && v < minimo;
  return (
    <div className={'agua-it' + (f || baixa ? ' agua-it--warn' : '')}>
      <span className="agua-ic" aria-hidden="true"><Icone n={f ? 'tri' : 'signal'} cls="sm" /></span>
      <div style={{ flex: 1 }}>
        <small>{t('Qualidade do sinal')}</small>
        <b className="num">{t(valor(l, 0))}{v !== null ? <i> / 99</i> : null}</b>
        {v !== null ? (
          <>
            <div className="agua-barra" role="meter" aria-valuemin={0} aria-valuemax={99} aria-valuenow={v} aria-label={t('Qualidade do sinal')}>
              <span style={{ width: (v / 99) * 100 + '%' }} /><i style={{ left: (minimo / 99) * 100 + '%' }} />
            </div>
            <span className="agua-sub">{t(baixa ? 'Sinal baixo: confira o gel e o cano cheio' : 'Sinal bom')}</span>
          </>
        ) : f ? <span className="agua-sub">{t('leitura com falha')}</span> : null}
      </div>
    </div>
  );
}

function Medidor({ d }: { d: DispositivoAgua }) {
  const { t } = useIdioma();
  const p = d.perfil, m = d.medicoes;
  const vz = m.vazao_instantanea;
  // Volume do último minuto (backend): estável para acompanhar um teste de volume.
  const minuto = d.ultimoMinuto && d.ultimoMinuto.litros !== null && d.ultimoMinuto.ciclos ? { litros: d.ultimoMinuto.litros, ciclos: d.ultimoMinuto.ciclos } : null;
  const lmin = vz && !falhou(vz) && /m3\/h|m³\/h/i.test(vz.unidade) ? vz.valor * LMIN_POR_M3H : null;
  return (
    <div className="agua-disp">
      <div className="agua-cab">
        <div>
          <b>{p ? p.nome : d.sensorIdRecebido ?? t('Sensor')} · {t(p?.titulo ?? 'sensor de água')}</b>
          <span className="agua-sub">{d.dispositivo}{d.identificadoPor ? t(' · ' + POR[d.identificadoPor]) : ''}{d.ultimaLeitura ? t(' · última leitura ' + t(haQuanto(d.ultimaLeitura))) : ''}</span>
        </div>
        {p ? <span className={'agua-tipo agua-tipo--' + p.tipo}>{t(TIPO[p.tipo])}</span> : null}
      </div>
      {d.perfilAnterior && p ? (
        <div className="agua-aviso agua-aviso--info" role="status">
          <Icone n="refresh" cls="sm" />
          <span>{t('Troca de sensor detectada: ')}{d.perfilAnterior} → {p.nome}{t('. As leituras já seguem o novo sensor; o consumo não soma o salto entre os contadores.')}</span>
        </div>
      ) : null}
      {p?.id === 'TUF-2000M' ? (
        <div className="agua-grid">
          <Bloco icone="drop" rotulo="Vazão" l={vz} dec={4} unAbaixo
            extra={lmin !== null ? <span className="agua-sub">{t('= ' + fDec(lmin, 2) + ' L/min' + (lmin < 0 ? ' · sentido contrário' : ''))}</span> : undefined} />
          <Bloco icone="wave" rotulo="Velocidade do fluxo" l={m.velocidade_fluxo} dec={3} unAbaixo />
          <Qualidade l={m.qualidade_sinal} minimo={p.qualidadeMinima ?? 60} />
          <Bloco icone="gauge" rotulo="Volume acumulado" l={m.volume_acumulado && !falhou(m.volume_acumulado) ? { ...m.volume_acumulado, valor: m.volume_acumulado.valor * 1000, unidade: 'L' } : m.volume_acumulado} dec={3}
            extra={m.volume_acumulado && !falhou(m.volume_acumulado) ? <span className="agua-sub">{t('= ' + fDec(m.volume_acumulado.valor, 4) + ' m³ no total')}</span> : undefined} />
          <Bloco icone="clock" rotulo="Volume no último minuto" dec={3} un="L"
            l={minuto ? { valor: minuto.litros, unidade: 'L', status: 'STATUS_NORMAL', em: d.ultimaLeitura ?? '' } : undefined}
            extra={minuto ? <span className="agua-sub">{t('soma dos últimos ' + minuto.ciclos * CICLO_S + ' s')}</span> : undefined} />
        </div>
      ) : p?.id === 'YF-S201' ? (
        <div className="agua-grid agua-grid--3">
          <Bloco icone="drop" rotulo="Vazão" l={vz} dec={2} />
          <Bloco icone="clock" rotulo="Volume no ciclo" l={m.volume_periodo} dec={2}
            extra={m.volume_periodo && !falhou(m.volume_periodo) ? <span className="agua-sub">{t('nos últimos 10 s · ≈ ' + fDec(mediaLmin(m.volume_periodo.valor), 1) + ' L/min')}</span> : undefined} />
          <Bloco icone="gauge" rotulo="Volume acumulado" l={m.volume_acumulado} dec={2} extra={<span className="agua-sub">{t('contado pelo ESP32 a partir dos pulsos')}</span>} />
        </div>
      ) : (
        <div className="empty" role="status">{t('Aguardando leituras reconhecidas deste dispositivo.')}</div>
      )}
    </div>
  );
}

function Pergunta({ q, perfis, podeResponder, aoResponder }: { q: PendenciaSensorAgua; perfis: PerfilSensorAgua[]; podeResponder: boolean; aoResponder: (msg: string) => void }) {
  const { t } = useIdioma();
  const [escolha, setEscolha] = useState<PerfilSensorAguaId | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const confirmar = async () => {
    if (!escolha) return;
    setEnviando(true); setErro(null);
    try {
      await informarSensorAgua(q.dispositivo, q.sensorId, escolha);
      aoResponder('Sensor informado: ' + escolha + '. As leituras guardadas entram na plataforma.');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar agora.');
    } finally {
      setEnviando(false);
    }
  };
  const exemplos = q.exemplos.map((x) => t(nomeMedicao(x.medicao)) + ' ' + t(fAuto(x.valor)) + ' ' + unidadeTela(x.unidade)).slice(0, 3).join(' · ');
  return (
    <div className="agua-pergunta" role="group" aria-label={t('Identificar o sensor de água de ' + q.dispositivo)}>
      <div className="agua-aviso agua-aviso--warn">
        <Icone n="tri" cls="sm" />
        <span>
          <b>{t('Não reconhecemos o sensor de água de ' + q.dispositivo + '.')}</b> {t('Ele publica como “')}{q.sensorId}” ({q.medicoes.map((x) => t(nomeMedicao(x))).join(', ')} {t('em')} {q.unidades.map(unidadeTela).join(', ')}).
          {' '}{q.guardadas} {t(q.guardadas === 1 ? 'leitura aguardando' : 'leituras aguardando')}{exemplos ? ': ' + exemplos : ''}.
        </span>
      </div>
      {podeResponder ? (
        <>
          <p className="agua-q" id={'agua-q-' + q.dispositivo + q.sensorId}>{t('Qual sensor está instalado?')}</p>
          <div className="agua-opcoes" role="radiogroup" aria-labelledby={'agua-q-' + q.dispositivo + q.sensorId}>
            {perfis.map((p) => (
              <label key={p.id} className={'agua-op' + (escolha === p.id ? ' agua-op--sel' : '')}>
                <input type="radio" name={'sensor-' + q.dispositivo + q.sensorId} checked={escolha === p.id} onChange={() => setEscolha(p.id)} />
                <span><b>{p.nome} · {t(p.titulo)}</b><small>{t(p.descricao)}</small></span>
              </label>
            ))}
          </div>
          {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{t(erro)}</div> : null}
          <button className="btn btn--cta" disabled={!escolha || enviando} onClick={confirmar}>{t(enviando ? 'Salvando…' : 'Confirmar sensor')}</button>
        </>
      ) : (
        <p className="agua-sub">{t('Aguardando a gestão de facilities informar qual sensor está instalado.')}</p>
      )}
    </div>
  );
}

export function SensorAgua({ perfil, versao = 0, aviso }: { perfil: 'gestor' | 'consultor'; versao?: number; aviso?: (m: string) => void }) {
  const { t } = useIdioma();
  const [d, setD] = useState<SensoresAgua | null>(null);
  const [falha, setFalha] = useState(false);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let vivo = true;
    const carregar = () => void buscarSensoresAgua().then((r) => { if (!vivo) return; if (r?.perfis) { setD(r); setFalha(false); } else setFalha(true); });
    carregar();
    window.addEventListener('ecofluxo:atualizar', carregar);
    return () => { vivo = false; window.removeEventListener('ecofluxo:atualizar', carregar); };
  }, [versao, recarga]);

  if (d && !d.dispositivos.length && !d.pendentes.length) return null;   // sem medidor de água no portfólio
  return (
    <section className="card agua" aria-labelledby="agua-t">
      <div className="chead">
        <div>
          <h3 id="agua-t">{t('Medidor de água')}</h3>
          <div className="cap">{t('O sensor é identificado a cada leitura: invasivo (YF-S201) ou ultrassônico (TUF-2000M)')}</div>
        </div>
      </div>
      {!d ? (
        <div className={'empty' + (falha ? ' empty--falha' : '')} role={falha ? 'alert' : 'status'}>
          {falha ? <><Icone n="tri" cls="sm" />{t('Não foi possível carregar o medidor de água.')}{' '}<button type="button" className="btn btn--white" onClick={() => setRecarga((x) => x + 1)}>{t('Tentar de novo')}</button></> : t('Verificando o sensor de água…')}
        </div>
      ) : (
        <>
          {d.pendentes.map((q) => (
            <Pergunta key={q.dispositivo + q.sensorId} q={q} perfis={d.perfis} podeResponder={perfil === 'gestor'}
              aoResponder={(m) => { aviso?.(m); setRecarga((x) => x + 1); }} />
          ))}
          {d.dispositivos.map((x) => <Medidor key={x.dispositivo} d={x} />)}
        </>
      )}
    </section>
  );
}
