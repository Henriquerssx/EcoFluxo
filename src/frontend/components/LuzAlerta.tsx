'use client';
// Luz de alerta comandada pelo painel (CT56), na tela Ativos do gestor. Normalmente o motor de alertas
// acende a luz do aparelho quando nasce um alerta e apaga quando não sobra nenhum aberto. Aqui a gestão
// acende e apaga à distância para testar o caminho painel -> backend -> broker MQTT -> ESP32 e depois
// devolve ao automático. A tela mostra se o broker confirmou o comando; o aparelho não confirma a
// execução, então a prova final é a luz na bancada.
import { useEffect, useRef, useState } from 'react';
import type { AcaoLuz, DispositivoLuz, LuzAlerta as Dados, ToqueBotao } from '@/lib/tipos';
import { buscarLuzAlerta, comandarLuzAlerta } from '@/lib/api';
import { dataHoraBrt, haQuanto } from '@/lib/formato';
import { Icone } from './ui';
import { useIdioma } from './IdiomaProvider';

const NOME_ACAO: Record<AcaoLuz, string> = { ligar: 'Acender', desligar: 'Apagar', automatico: 'Voltar ao automático' };
const ESTADO: Record<'ligar' | 'desligar', string> = { ligar: 'acesa', desligar: 'apagada' };

// Toque no botão da bancada: o mais recente entre dois (pela hora em que o backend recebeu; as duas
// horas vêm do mesmo servidor). Empate ou hora ilegível: fica o primeiro.
const maisRecente = (a: ToqueBotao | null | undefined, b: ToqueBotao | null | undefined) => {
  if (!a) return b ?? null;
  if (!b) return a;
  return Date.parse(b.em) > Date.parse(a.em) ? b : a;
};
// Antes do primeiro ciclo de medição o display ainda não tem telas (o firmware manda tela 0 de 0).
const textoToque = (t: ToqueBotao) =>
  'Toque nº ' + t.acionamento + ' · ' + (t.totalTelas > 0 ? 'tela ' + t.tela + ' de ' + t.totalTelas + ' no display' : 'display inicializando');

function Aparelho({ d, aoEnviar }: { d: DispositivoLuz; aoEnviar: (m: string) => void }) {
  const [enviando, setEnviando] = useState<AcaoLuz | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const { t } = useIdioma();
  const c = d.ultimoComando;
  const toque = d.ultimoToque ?? null;
  // "luz acesa" / "luz apagada" no meio da frase: a regra de tradução casa com "Luz ..." no começo.
  const luz = (e: 'ligar' | 'desligar') => { const s = t('Luz ' + ESTADO[e]); return s.charAt(0).toLowerCase() + s.slice(1); };
  const manualDiferente = !!c && c.entregue && c.acao !== 'automatico' && c.enviada !== d.automatico;
  const alertas = d.alertasAbertos;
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
          <b>{d.ativo || d.dispositivo}</b>
          <span className="agua-sub">{d.ativo ? d.dispositivo : t('Dispositivo de sinalização')}</span>
        </div>
        <span className={'chip chip--plain luz-com' + (d.comunicando ? ' luz-com--ok' : '')}>
          <Icone n={d.comunicando ? 'signal' : 'off'} cls="sm" />
          {d.comunicando ? t('Comunicando · ' + t(haQuanto(d.ultimaComunicacao))) : t('Sem comunicação')}
        </span>
      </div>
      <div className={'luz-estado' + (d.automatico === 'ligar' ? ' luz-estado--on' : '')}>
        <span className="luz-estado__icone" aria-hidden="true"><Icone n={d.automatico === 'ligar' ? 'bell' : 'off'} /></span>
        <div>
          <b>{t('Luz ' + ESTADO[d.automatico])}</b>
          <span>{t(manualDiferente ? 'Controle manual ativo' : 'Controle automático')}{' · '}{t(alertas ? alertas + ' alerta' + (alertas === 1 ? '' : 's') + ' aberto' + (alertas === 1 ? '' : 's') : 'nenhum alerta aberto')}</span>
        </div>
      </div>
      <p className="luz-nota">{t('No automático, acende com alerta aberto ou temperatura de 35 °C ou mais. Confirme a luz na bancada: verde fixo e amarelo piscando indica alerta.')}</p>
      {!d.comunicando ? (
        <div className="agua-aviso agua-aviso--warn" role="status"><Icone n="tri" cls="sm" /><span>{t('Sem comunicação. O comando fica pendente até o aparelho reconectar.')}</span></div>
      ) : null}
      {manualDiferente ? (
        <div className="agua-aviso agua-aviso--info" role="status"><Icone n="info" cls="sm" /><span>{t('Luz em teste manual. Ao terminar, use “Voltar ao automático”.')}</span></div>
      ) : null}
      {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{t(erro)}</div> : null}
      <details className="luz-detalhes">
        <summary>{t('Detalhes e atividade')}</summary>
        <dl className="luz-info">
          <div><dt>{t('Tópico do aparelho')}</dt><dd>{d.topico ?? t('Aguardando a primeira leitura')}</dd></div>
          <div>
            <dt>{t('Último comando')}</dt>
            <dd>
              {c ? t(NOME_ACAO[c.acao]) + (c.acao === 'automatico' ? ' (' + luz(c.enviada) + ')' : '') + ' · ' + c.por + ' · ' + t(dataHoraBrt(c.em)) : t('Nenhum desde que o servidor ligou')}
              {c ? <small className={c.entregue ? 'luz-ok' : 'luz-falha'}>{c.entregue ? t('Broker confirmou o recebimento') : t('Não entregue: ' + t(c.erro ?? 'sem resposta do broker'))}</small> : null}
            </dd>
          </div>
          <div className="luz-info__botao">
            <dt>{t('Botão da bancada')}</dt>
            <dd>
              <span><span aria-live="polite">{t(toque ? textoToque(toque) : 'Nenhum toque desde que o servidor ligou')}</span>{toque ? ' · ' + t(haQuanto(toque.em)) : ''}</span>
              <small>{t(toque ? 'Recebido em ' + dataHoraBrt(toque.em) + (toque.horaColeta ? ' (tocado às ' + dataHoraBrt(toque.horaColeta).slice(-5) + ' no aparelho)' : '') : 'Toque no botão do aparelho para mudar a tela do display.')}</small>
            </dd>
          </div>
        </dl>
      </details>
      <div className="luz-acoes">
        {(['ligar', 'desligar', 'automatico'] as AcaoLuz[]).map((a) => (
          <button key={a} className={'btn ' + (a === 'automatico' ? 'btn--soft' : 'btn--cta')} disabled={!!enviando || !d.topico} onClick={() => void enviar(a)}>
            <Icone n={a === 'ligar' ? 'bell' : a === 'desligar' ? 'off' : 'refresh'} cls="sm" />
            {t(enviando === a ? 'Enviando…' : a === 'automatico' ? NOME_ACAO[a] : NOME_ACAO[a] + ' para testar')}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LuzAlerta({ versao = 0, aviso }: { versao?: number; aviso?: (m: string) => void }) {
  const { t } = useIdioma();
  const [d, setD] = useState<Dados | null>(null);
  const [falha, setFalha] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [, setRelogio] = useState(0);
  // Toques recebidos ao vivo, por dispositivo. Ficam guardados fora do estado para não se perderem:
  // um toque que chega antes da primeira resposta da API (cartão ainda carregando) entra quando ela
  // chegar, e uma resposta pedida antes do toque não volta o cartão para um toque mais antigo.
  const aoVivo = useRef(new Map<string, ToqueBotao>());
  const comToquesAoVivo = (dados: Dados): Dados => ({
    ...dados,
    dispositivos: dados.dispositivos.map((p) => ({ ...p, ultimoToque: maisRecente(p.ultimoToque, aoVivo.current.get(p.dispositivo)) })),
  });
  // Toque no botão da bancada chegando ao vivo (Painel repassa o evento "botao" do backend).
  useEffect(() => {
    const aoTocar = (e: Event) => {
      const x = (e as CustomEvent<ToqueBotao & { dispositivo?: string }>).detail;
      if (!x?.dispositivo || !Number.isInteger(x.acionamento) || !Number.isInteger(x.tela) || !Number.isInteger(x.totalTelas) || typeof x.em !== 'string') return;
      const toque: ToqueBotao = { acionamento: x.acionamento, tela: x.tela, totalTelas: x.totalTelas, horaColeta: x.horaColeta ?? null, uptimeS: x.uptimeS ?? null, em: x.em };
      const guardado = maisRecente(aoVivo.current.get(x.dispositivo), toque);
      if (guardado) aoVivo.current.set(x.dispositivo, guardado);
      setD((atual) => atual && comToquesAoVivo(atual));
    };
    window.addEventListener('ecofluxo:botao', aoTocar);
    return () => window.removeEventListener('ecofluxo:botao', aoTocar);
    // comToquesAoVivo só lê a ref: não precisa recriar o ouvinte.
  }, []);
  useEffect(() => {
    let vivo = true;
    void buscarLuzAlerta().then((r) => { if (!vivo) return; if (r?.dispositivos) { setD(comToquesAoVivo(r)); setFalha(false); } else setFalha(true); });
    return () => { vivo = false; };
  }, [versao, recarga]);
  // "há X s" do último toque e da última comunicação: redesenha a cada 15 s para não ficar parado.
  useEffect(() => {
    const r = setInterval(() => setRelogio((n) => n + 1), 15000);
    return () => clearInterval(r);
  }, []);
  if (d && !d.dispositivos.length) return null;
  return (
    <section className="card luz" aria-labelledby="luz-t">
      <div className="chead">
        <div>
          <h3 id="luz-t">{t('Luz de alerta')}</h3>
          <div className="cap">{t('Estado e teste do sinalizador')}</div>
        </div>
      </div>
      {!d ? (
        <div className={'empty' + (falha ? ' empty--falha' : '')} role={falha ? 'alert' : 'status'}>
          {falha ? <><Icone n="tri" cls="sm" />{t('Não foi possível carregar a luz de alerta.')}{' '}<button type="button" className="btn btn--white" onClick={() => setRecarga((n) => n + 1)}>{t('Tentar de novo')}</button></> : t('Carregando os aparelhos…')}
        </div>
      ) : (
        d.dispositivos.map((x) => <Aparelho key={x.dispositivo} d={x} aoEnviar={(m) => { aviso?.(m); setRecarga((n) => n + 1); }} />)
      )}
    </section>
  );
}
