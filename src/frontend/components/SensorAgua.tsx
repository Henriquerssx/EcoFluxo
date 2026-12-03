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
  const f = falhou(l);
  const texto = valor(l, dec);
  const unidade = l && !f ? un ?? unidadeTela(l.unidade) : '';
  // Tamanho em caracteres (a unidade tem 62% da fonte do número): a fonte acompanha a largura do bloco.
  // Com a unidade na linha de baixo (vazão em m³/h, velocidade em m/s), conta só o número.
  const tamanho = texto.length + (unidade && !unAbaixo ? (unidade.length + 1) * 0.62 : 0);
  return (
    <div className={'agua-it' + (f || aviso ? ' agua-it--warn' : '')}>
      <span className="agua-ic" aria-hidden="true"><Icone n={f ? 'tri' : icone} cls="sm" /></span>
      <div>
        <small>{rotulo}</small>
        <b className="num agua-num" style={{ '--n': tamanho } as CSSProperties}>{texto}{unidade && !unAbaixo ? <i>{'\u00a0' + unidade}</i> : null}</b>
        {unidade && unAbaixo ? <i className="num agua-un">{unidade}</i> : null}
        {f ? <span className="agua-sub">leitura com falha, fora dos totais</span> : extra}
      </div>
    </div>
  );
}

/** Qualidade do sinal do TUF-2000M (0 a 99): barra com a marca do mínimo confiável (60). */
function Qualidade({ l, minimo }: { l?: LeituraSensorAgua; minimo: number }) {
  const f = falhou(l), v = l && !f ? Math.max(0, Math.min(99, l.valor)) : null;
  const baixa = v !== null && v < minimo;
  return (
    <div className={'agua-it' + (f || baixa ? ' agua-it--warn' : '')}>
      <span className="agua-ic" aria-hidden="true"><Icone n={f ? 'tri' : 'signal'} cls="sm" /></span>
      <div style={{ flex: 1 }}>
        <small>Qualidade do sinal</small>
        <b className="num">{valor(l, 0)}{v !== null ? <i> / 99</i> : null}</b>
        {v !== null ? (
          <>
            <div className="agua-barra" role="meter" aria-valuemin={0} aria-valuemax={99} aria-valuenow={v} aria-label="Qualidade do sinal">
              <span style={{ width: (v / 99) * 100 + '%' }} /><i style={{ left: (minimo / 99) * 100 + '%' }} />
            </div>
            <span className="agua-sub">{baixa ? 'Sinal baixo: confira o gel e o cano cheio' : 'Sinal bom'}</span>
          </>
        ) : f ? <span className="agua-sub">leitura com falha</span> : null}
      </div>
    </div>
  );
}

function Medidor({ d }: { d: DispositivoAgua }) {
  const p = d.perfil, m = d.medicoes;
  const vz = m.vazao_instantanea;
  // Volume do último minuto (backend): estável para acompanhar um teste de volume.
  const minuto = d.ultimoMinuto && d.ultimoMinuto.litros !== null && d.ultimoMinuto.ciclos ? { litros: d.ultimoMinuto.litros, ciclos: d.ultimoMinuto.ciclos } : null;
  const lmin = vz && !falhou(vz) && /m3\/h|m³\/h/i.test(vz.unidade) ? vz.valor * LMIN_POR_M3H : null;
  return (
    <div className="agua-disp">
      <div className="agua-cab">
        <div>
          <b>{p ? p.nome : d.sensorIdRecebido ?? 'Sensor'} · {p?.titulo ?? 'sensor de água'}</b>
          <span className="agua-sub">{d.dispositivo}{d.identificadoPor ? ' · ' + POR[d.identificadoPor] : ''}{d.ultimaLeitura ? ' · última leitura ' + haQuanto(d.ultimaLeitura) : ''}</span>
        </div>
        {p ? <span className={'agua-tipo agua-tipo--' + p.tipo}>{TIPO[p.tipo]}</span> : null}
      </div>
      {d.perfilAnterior && p ? (
        <div className="agua-aviso agua-aviso--info" role="status">
          <Icone n="refresh" cls="sm" />
          <span>Troca de sensor detectada: {d.perfilAnterior} → {p.nome}. O tratamento das leituras mudou sozinho, e o consumo não soma o salto entre o contador antigo e o novo.</span>
        </div>
      ) : null}
      {p?.id === 'TUF-2000M' ? (
        <div className="agua-grid">
          <Bloco icone="drop" rotulo="Vazão" l={vz} dec={4} unAbaixo
            extra={lmin !== null ? <span className="agua-sub">{'= ' + fDec(lmin, 2) + ' L/min' + (lmin < 0 ? ' · sentido contrário' : '')}</span> : undefined} />
          <Bloco icone="wave" rotulo="Velocidade do fluxo" l={m.velocidade_fluxo} dec={3} unAbaixo />
          <Qualidade l={m.qualidade_sinal} minimo={p.qualidadeMinima ?? 60} />
          <Bloco icone="gauge" rotulo="Volume acumulado" l={m.volume_acumulado && !falhou(m.volume_acumulado) ? { ...m.volume_acumulado, valor: m.volume_acumulado.valor * 1000, unidade: 'L' } : m.volume_acumulado} dec={3}
            extra={m.volume_acumulado && !falhou(m.volume_acumulado) ? <span className="agua-sub">{'= ' + fDec(m.volume_acumulado.valor, 4) + ' m³ no total'}</span> : undefined} />
          <Bloco icone="clock" rotulo="Volume no último minuto" dec={3} un="L"
            l={minuto ? { valor: minuto.litros, unidade: 'L', status: 'STATUS_NORMAL', em: d.ultimaLeitura ?? '' } : undefined}
            extra={minuto ? <span className="agua-sub">{'soma dos últimos ' + minuto.ciclos * CICLO_S + ' s'}</span> : undefined} />
        </div>
      ) : p?.id === 'YF-S201' ? (
        <div className="agua-grid agua-grid--3">
          <Bloco icone="drop" rotulo="Vazão" l={vz} dec={2} />
          <Bloco icone="clock" rotulo="Volume no ciclo" l={m.volume_periodo} dec={2}
            extra={m.volume_periodo && !falhou(m.volume_periodo) ? <span className="agua-sub">{'nos últimos 10 s · ≈ ' + fDec(mediaLmin(m.volume_periodo.valor), 1) + ' L/min'}</span> : undefined} />
          <Bloco icone="gauge" rotulo="Volume acumulado" l={m.volume_acumulado} dec={2} extra={<span className="agua-sub">contado pelo ESP32 a partir dos pulsos</span>} />
        </div>
      ) : (
        <div className="empty">Aguardando leituras reconhecidas deste dispositivo.</div>
      )}
    </div>
  );
}

function Pergunta({ q, perfis, podeResponder, aoResponder }: { q: PendenciaSensorAgua; perfis: PerfilSensorAgua[]; podeResponder: boolean; aoResponder: (msg: string) => void }) {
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
  const exemplos = q.exemplos.map((x) => nomeMedicao(x.medicao) + ' ' + fAuto(x.valor) + ' ' + unidadeTela(x.unidade)).slice(0, 3).join(' · ');
  return (
    <div className="agua-pergunta" role="group" aria-label={'Identificar o sensor de água de ' + q.dispositivo}>
      <div className="agua-aviso agua-aviso--warn">
        <Icone n="tri" cls="sm" />
        <span>
          <b>Não reconhecemos o sensor de água de {q.dispositivo}.</b> Ele publica como “{q.sensorId}” ({q.medicoes.map(nomeMedicao).join(', ')} em {q.unidades.map(unidadeTela).join(', ')}).
          {' '}{q.guardadas} leitura{q.guardadas === 1 ? '' : 's'} aguardando{exemplos ? ': ' + exemplos : ''}.
        </span>
      </div>
      {podeResponder ? (
        <>
          <p className="agua-q">Qual sensor está instalado?</p>
          <div className="agua-opcoes" role="radiogroup" aria-label="Sensor instalado">
            {perfis.map((p) => (
              <label key={p.id} className={'agua-op' + (escolha === p.id ? ' agua-op--sel' : '')}>
                <input type="radio" name={'sensor-' + q.dispositivo + q.sensorId} checked={escolha === p.id} onChange={() => setEscolha(p.id)} />
                <span><b>{p.nome} · {p.titulo}</b><small>{p.descricao}</small></span>
              </label>
            ))}
          </div>
          {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
          <button className="btn btn--cta" disabled={!escolha || enviando} onClick={confirmar}>{enviando ? 'Salvando…' : 'Confirmar sensor'}</button>
        </>
      ) : (
        <p className="agua-sub">Aguardando a gestão de facilities informar qual sensor está instalado.</p>
      )}
    </div>
  );
}

export function SensorAgua({ perfil, versao = 0, aviso }: { perfil: 'gestor' | 'consultor'; versao?: number; aviso?: (m: string) => void }) {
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
    <section className="card agua" aria-label="Medidor de água">
      <div className="chead">
        <div>
          <h3>Medidor de água</h3>
          <div className="cap">O sensor é identificado a cada leitura: invasivo (YF-S201) ou ultrassônico (TUF-2000M)</div>
        </div>
      </div>
      {!d ? (
        <div className={'empty' + (falha ? ' empty--falha' : '')}>{falha ? <><Icone n="tri" cls="sm" />Não foi possível carregar o medidor de água agora.</> : 'Verificando o sensor de água…'}</div>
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
