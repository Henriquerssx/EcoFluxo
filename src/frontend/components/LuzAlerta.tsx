'use client';
// Luz de alerta comandada pelo painel (CT56), na tela Ativos do gestor. Normalmente o motor de alertas
// acende a luz do aparelho quando nasce um alerta e apaga quando não sobra nenhum aberto. Aqui a gestão
// acende e apaga à distância para testar o caminho painel -> backend -> broker MQTT -> ESP32 e depois
// devolve ao automático. A tela mostra se o broker confirmou o comando; o aparelho não confirma a
// execução, então a prova final é a luz na bancada.
import { useEffect, useState } from 'react';
import type { AcaoLuz, DispositivoLuz, LuzAlerta as Dados } from '@/lib/tipos';
import { buscarLuzAlerta, comandarLuzAlerta } from '@/lib/api';
import { dataHoraBrt, haQuanto } from '@/lib/formato';
import { Icone } from './ui';

const NOME_ACAO: Record<AcaoLuz, string> = { ligar: 'Acender', desligar: 'Apagar', automatico: 'Voltar ao automático' };
const ESTADO: Record<'ligar' | 'desligar', string> = { ligar: 'acesa', desligar: 'apagada' };

function Aparelho({ d, aoEnviar }: { d: DispositivoLuz; aoEnviar: (m: string) => void }) {
  const [enviando, setEnviando] = useState<AcaoLuz | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const c = d.ultimoComando;
  const manualDiferente = !!c && c.entregue && c.acao !== 'automatico' && c.enviada !== d.automatico;
  const enviar = async (acao: AcaoLuz) => {
    setEnviando(acao); setErro(null);
    try {
      const r = await comandarLuzAlerta(d.dispositivo, acao);
      aoEnviar(NOME_ACAO[acao] + ': comando entregue ao broker para ' + d.dispositivo + ' (luz ' + ESTADO[r.enviada] + '). Confira a luz na bancada.');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível enviar o comando agora.');
    } finally {
      setEnviando(null);
    }
  };
  return (
    <div className="luz-disp">
      <div className="luz-cab">
        <div>
          <b>{d.dispositivo}{d.ativo ? ' · ' + d.ativo : ''}</b>
          <span className="agua-sub">{d.topico ?? 'tópico ainda desconhecido (aguardando a primeira leitura)'}</span>
        </div>
        <span className={'chip chip--plain luz-com' + (d.comunicando ? ' luz-com--ok' : '')}>
          <Icone n={d.comunicando ? 'signal' : 'off'} cls="sm" />
          {d.comunicando ? 'Comunicando · ' + haQuanto(d.ultimaComunicacao) : 'Sem comunicação'}
        </span>
      </div>
      <dl className="luz-info">
        <div><dt>Pelos alertas</dt><dd>{'Luz ' + ESTADO[d.automatico] + (d.alertasAbertos ? ' · ' + d.alertasAbertos + ' alerta' + (d.alertasAbertos === 1 ? '' : 's') + ' aberto' + (d.alertasAbertos === 1 ? '' : 's') : ' · nenhum alerta aberto')}</dd></div>
        <div>
          <dt>Último comando manual</dt>
          <dd>
            {c ? NOME_ACAO[c.acao] + (c.acao === 'automatico' ? ' (luz ' + ESTADO[c.enviada] + ')' : '') + ' · ' + c.por + ' · ' + dataHoraBrt(c.em) : 'Nenhum desde que o servidor ligou'}
            {c ? <small className={c.entregue ? 'luz-ok' : 'luz-falha'}>{c.entregue ? 'Broker confirmou o recebimento' : 'Não entregue: ' + (c.erro ?? 'sem resposta do broker')}</small> : null}
          </dd>
        </div>
      </dl>
      {!d.comunicando ? (
        <div className="agua-aviso agua-aviso--warn" role="status"><Icone n="tri" cls="sm" /><span>O aparelho está sem comunicação: o comando fica retido no broker e é aplicado quando ele reconectar.</span></div>
      ) : null}
      {manualDiferente ? (
        <div className="agua-aviso agua-aviso--info" role="status"><Icone n="info" cls="sm" /><span>A luz está em teste manual, diferente do estado dos alertas. Ao terminar o teste, use “Voltar ao automático”.</span></div>
      ) : null}
      {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
      <div className="luz-acoes">
        {(['ligar', 'desligar', 'automatico'] as AcaoLuz[]).map((a) => (
          <button key={a} className={'btn ' + (a === 'automatico' ? 'btn--soft' : 'btn--cta')} disabled={!!enviando || !d.topico} onClick={() => void enviar(a)}>
            <Icone n={a === 'ligar' ? 'bell' : a === 'desligar' ? 'off' : 'refresh'} cls="sm" />
            {enviando === a ? 'Enviando…' : NOME_ACAO[a]}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LuzAlerta({ versao = 0, aviso }: { versao?: number; aviso?: (m: string) => void }) {
  const [d, setD] = useState<Dados | null>(null);
  const [falha, setFalha] = useState(false);
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {
    let vivo = true;
    void buscarLuzAlerta().then((r) => { if (!vivo) return; if (r?.dispositivos) { setD(r); setFalha(false); } else setFalha(true); });
    return () => { vivo = false; };
  }, [versao, recarga]);
  if (d && !d.dispositivos.length) return null;
  return (
    <section className="card luz" aria-label="Luz de alerta">
      <div className="chead">
        <div>
          <h3>Luz de alerta</h3>
          <div className="cap">Teste à distância (CT56): acenda e apague a luz do aparelho pelo painel</div>
        </div>
      </div>
      <p className="luz-nota">
        A plataforma acende a luz sozinha quando nasce um alerta e apaga quando não sobra nenhum aberto. O aparelho não devolve confirmação:
        confira na bancada (verde fixo com amarelo piscando = alerta). Ele também acende sozinho com a temperatura a partir de 35 °C.
      </p>
      {!d ? (
        <div className={'empty' + (falha ? ' empty--falha' : '')}>{falha ? <><Icone n="tri" cls="sm" />Não foi possível carregar a luz de alerta agora.</> : 'Carregando os aparelhos…'}</div>
      ) : (
        d.dispositivos.map((x) => <Aparelho key={x.dispositivo} d={x} aoEnviar={(m) => { aviso?.(m); setRecarga((n) => n + 1); }} />)
      )}
    </section>
  );
}
