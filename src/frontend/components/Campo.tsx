'use client';
// Visão do Técnico(a) de manutenção (RF08 / RF09), um app simples para o celular:
// - Início: quantos alertas esperam na fila e o próximo atendimento sugerido;
// - Alertas: os alertas abertos dos prédios dele, do mais crítico ao menos crítico (Tier 1 primeiro),
//   inclusive os avisos escritos pela gestão;
// - Ficha do equipamento: local, anomalia, leitura, responsável, limite e histórico; o atendimento vai
//   de aberto -> em atendimento -> resolvido, com a correção e o número da OS da JLL (a plataforma não
//   abre nem fecha OS, RN02);
// - Conta: dados do usuário e Sair.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AlertaTela, AtivoCampo, Campo, FichaAlerta, Nivel } from '@/lib/tipos';
import { buscarFicha, iniciarAtendimento, resolverAlerta } from '@/lib/api';
import { dur, haQuanto } from '@/lib/formato';
import { agruparEixos, nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { leituraDoAlerta } from '@/lib/leituraAlerta';
import { quando } from '@/lib/comunicacao';
import { primeiroNome, sair, type Usuario } from '@/lib/sessao';
import { esquemaResolucao, type DadosResolucao } from '@/lib/validacao';
import { instalarApp, situacaoComPendentes, usePwa } from '@/lib/pwa';
import { ChipNivel, ContadorEscalonamento, Estado, Icone, LEITURA, LVL, Rb, SIT, SeloNatureza, iconeDaCategoria, iconeDoTipo } from './ui';

export type AbaCampo = 'inicio' | 'alertas' | 'conta';
type Filtro = 'all' | 'aguardando' | 'andamento';

/**
 * Nível de cada ocorrência na fila, com a mesma palavra, cor e ícone em toda a plataforma:
 * - Crítico: agir agora (alerta de medição: LED e buzzer contínuo por 5 s);
 * - Atenção: verificar hoje (LED);
 * - Aviso: informativo, sem urgência (comunicação, cartão microSD, falha de sensor, aviso da gestão).
 *   Cartão, sensor e aviso da gestão tocam um aviso sonoro de 5 s em grupos de 2 bipes
 *   (3 bipes por grupo se o aviso da gestão for Crítico).
 * Aviso da gestão marcado como Crítico entra em Crítico.
 */
export type Secao = 'critico' | 'atencao' | 'aviso';
export const secaoDo = (a: Pick<AlertaTela, 'nivel' | 'tipo' | 'categoria'>): Secao =>
  a.nivel === 'critico' ? 'critico' : a.tipo === 'aviso' || a.categoria === 'aviso' || a.categoria === 'comunicacao' || a.categoria === 'sensor' ? 'aviso' : 'atencao';
export const SECAO: Record<Secao, { t: string; plural: string; o: string; i: 'oct' | 'tri' | 'info' }> = {
  critico: { t: 'Crítico', plural: 'Críticos', o: 'agir agora', i: 'oct' },
  atencao: { t: 'Atenção', plural: 'Atenção', o: 'verificar hoje', i: 'tri' },
  aviso: { t: 'Aviso', plural: 'Avisos', o: 'informativo, sem urgência', i: 'info' },
};
/**
 * Contingência no próprio atendimento: o que fazer nos avisos de saúde do dispositivo, com os passos
 * que o firmware suporta (reencaixe do cartão, portal do Wi-Fi pelo botão, EN para sair do modo
 * degradado) e o que a plataforma faz sozinha enquanto isso.
 */
const CONTINGENCIA: Record<string, { passos: string[]; enquanto: string }> = {
  cartao_sd: {
    passos: [
      'Desligue o ESP32 e reencaixe o cartão microSD (formatado em FAT32).',
      'Ligue de novo e confira no LCD: "SD: OK" na abertura e sem "SD!" nas telas.',
      'Se o aviso voltar, troque o cartão e confira a fonte e o cabo de alimentação.',
      'Se o LCD mostrar "SD: DESATIVADO" (modo degradado), aperte o botão EN depois de corrigir.',
    ],
    enquanto: 'As leituras seguem pela rede, sem a cópia no cartão. O aviso se resolve sozinho depois de 5 min de cartão estável.',
  },
  comunicacao: {
    passos: [
      'Confira se o ESP32 está ligado e com os LEDs de estado acesos.',
      'Se a rede Wi-Fi mudou, segure o botão do ESP32 por 10 s para abrir o portal e escolha a rede.',
      'Se continuar sem enviar, desligue e ligue o ESP32.',
    ],
    enquanto: 'Com o cartão microSD, nada se perde: ao voltar, o ESP32 envia o que ficou guardado. O aviso se resolve sozinho quando a bancada volta a enviar.',
  },
  falha_sensor: {
    passos: [
      'Confira o cabo e o conector do sensor no ESP32 (fio solto é a causa mais comum).',
      'Em "Outras leituras do ativo", confira se a medição do sensor aparece com falha.',
      'Se o cabo estiver firme, desligue e ligue o ESP32; persistindo, troque o sensor.',
    ],
    enquanto: 'As leituras desse sensor ficam fora dos totais e não disparam alerta de limite. O aviso se resolve sozinho na primeira leitura válida.',
  },
};
/** Alertas de medição: o atendimento quando o técnico não pode resolver na hora. */
const CONTINGENCIA_MEDICAO = {
  passos: [
    'Confira em "Agora" se a leitura ainda está fora do limite: se voltou ao normal, registre o que foi visto.',
    'Leitura impossível (ex.: salto brusco) costuma ser sensor solto: confira o sensor antes do equipamento.',
    'Inicie o atendimento para a equipe saber que alguém está no local.',
    'Sem como resolver agora: mantenha o alerta em atendimento e avise a gestão; ao concluir, registre a correção com o nº da OS da JLL.',
  ],
  enquanto: 'Atenção sem atendimento no prazo do limite vira Crítico (escalonado), e o buzzer do ESP32 toca.',
};

/** Título sem o código do dispositivo entre parênteses: o ativo já diz onde é. */
export const tituloCurto = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, '');

/** Tempo sem leitura (em minutos, com fração): "40 s", "12 min", "1 h 05". */
const tempoSemLeitura = (min: number) => (min < 1 ? Math.max(1, Math.round(min * 60)) + ' s' : dur(Math.round(min)));
/** Leitura do alerta: no de comunicação, o valor é o tempo sem leitura; aviso da gestão não tem. */
const textoLeitura = (a: Pick<AlertaTela, 'categoria' | 'leitura' | 'medicao'>) =>
  !a.leitura || a.categoria === 'aviso' || a.medicao === 'cartao_sd' || a.medicao === 'falha_sensor' ? null : a.medicao === 'comunicacao' ? 'sem leitura há ' + tempoSemLeitura(a.leitura.valor) : valorLeitura(a.leitura);

/** Linha curta da situação: "Sem confirmação · há 8 min" ou "Em atendimento · há 12 min". */
const haTempo = (min: number) => (min < 1 ? 'agora' : 'há ' + dur(min));
const linhaSituacao = (a: AlertaTela) => (a.situacao === 'PENDENTE' ? 'Sem confirmação' : SIT[a.situacao]) + ' · ' + haTempo(a.haMin);

function ChipSituacao({ s }: { s: AlertaTela['situacao'] }) {
  const cls = s === 'PENDENTE' ? 'sit--aberto' : s === 'CONFIRMADO' ? 'sit--andamento' : 'sit--resolvido';
  return <span className={'chip ' + cls}><Icone n={s === 'PENDENTE' ? 'bell' : s === 'CONFIRMADO' ? 'wrench' : 'check'} cls="sm" />{SIT[s]}</span>;
}

/** Cartão do alerta: ícone da categoria, ativo, anomalia e a situação. Toque abre a ficha. */
function CartaoAlerta({ a, i, abrir, comNivel = false }: { a: AlertaTela; i: number; abrir: () => void; comNivel?: boolean }) {
  const s = secaoDo(a);
  const pendente = usePwa().acoes.some((x) => x.alertaId === a.id);
  return (
    <article className={'acard m-card acard--click acard--' + s} style={{ '--i': i } as CSSProperties} role="button" tabIndex={0}
      aria-label={SECAO[s].t + ': ' + tituloCurto(a.titulo) + ', ' + a.ativo + '. ' + linhaSituacao(a) + '. Abrir a ficha.'}
      onClick={abrir} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } }}>
      <div className="row">
        <span className={'ic ' + s} aria-hidden="true"><Icone n={iconeDaCategoria(a.categoria)} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          {comNivel ? <span className={'m-nivel m-nivel--' + s}><Icone n={SECAO[s].i} cls="xs" />{SECAO[s].t + ' · ' + SECAO[s].o}</span> : null}
          <b>{tituloCurto(a.titulo)}</b>
          <SeloNatureza a={a} />
          <small>{a.ativo + (a.hvac && s !== 'aviso' ? ' · climatização' : '')}</small>
          <small className={'m-sit' + (a.situacao === 'CONFIRMADO' ? ' m-sit--and' : '')}>{linhaSituacao(a) + (a.escalonado && (a.situacao !== 'PENDENTE' || pendente) ? ' · escalonado' : '') + (pendente ? ' · envio pendente' : '')}</small>
          {/* Atendimento já confirmado sem internet (envio pendente): o contador some, como no servidor. */}
          {pendente ? null : <ContadorEscalonamento a={a} />}
        </div>
        <span className="rb rb--line rb--sm" aria-hidden="true"><Icone n="arrowR" cls="sm" /></span>
      </div>
    </article>
  );
}

/** Contagem por nível, na mesma ordem e com as mesmas palavras da lista. */
function ResumoNiveis({ alertas }: { alertas: AlertaTela[] }) {
  const n = (s: Secao) => alertas.filter((a) => secaoDo(a) === s).length;
  return (
    <div className="m-niveis" aria-label="Fila por nível">
      {(['critico', 'atencao', 'aviso'] as Secao[]).map((s) => (
        <span key={s} className={'m-niv m-niv--' + s + (n(s) ? '' : ' m-niv--zero')}><Icone n={SECAO[s].i} cls="xs" /><b className="num">{n(s)}</b>{n(s) === 1 ? SECAO[s].t : SECAO[s].plural}</span>
      ))}
    </div>
  );
}

/* ===== Início ===== */
function Inicio({ d, usuario, ir, abrir }: { d: Campo | null; usuario: Usuario; ir: (a: AbaCampo) => void; abrir: (id: string) => void }) {
  const alertas = d?.alertas ?? [];
  const pendentes = alertas.filter((a) => a.situacao === 'PENDENTE');
  const andamento = alertas.length - pendentes.length;
  // A lista já vem do mais crítico ao menos crítico; o próximo é o primeiro ainda sem atendimento.
  const proximo = pendentes[0] ?? alertas[0] ?? null;
  const predios = (d?.predios ?? []).join(', ');
  return (
    <>
      <div className="m-topo">
        <h2>Olá, {primeiroNome(usuario)}</h2>
        <p className="lead">{(predios || 'Equipe de manutenção') + ' · sincronizado ' + (d ? haQuanto(d.atualizadoEm) : 'agora')}</p>
      </div>
      {d && !(d.predios ?? []).length ? <div className="empty">Nenhum prédio está sob a sua responsabilidade. Fale com a gestão de facilities.</div> : (
        <>
          <section className="card card--dark m-kpi" style={{ '--i': 0 } as CSSProperties}>
            <div className="m-kpi-topo">
              <span className="tag tag--dark">Pendentes na sua fila</span>
              <Rb icone="ur" label="Ver alertas" cls="rb--light rb--sm" onClick={() => ir('alertas')} />
            </div>
            <div className="big num">{d ? pendentes.length : '—'}</div>
            <div className="cap">
              {!d ? 'Carregando a fila…' : pendentes.length ? 'aguardando atendimento' : 'Nenhum alerta aguardando. Bom trabalho.'}
              {andamento ? ' · ' + andamento + ' em atendimento' : ''}
            </div>
          </section>
          {alertas.length ? <ResumoNiveis alertas={alertas} /> : null}
          {proximo ? (
            <>
              <div className="cap m-rotulo">Comece por aqui</div>
              <CartaoAlerta a={proximo} i={1} abrir={() => abrir(proximo.id)} comNivel />
            </>
          ) : null}
          <button className="btn btn--accent m-bloco" onClick={() => ir('alertas')}>Ver alertas <Icone n="arrowR" cls="sm" /></button>
          <EstadoAtivos ativos={d?.ativos ?? []} carregado={!!d} />
        </>
      )}
    </>
  );
}

/* ===== Estado dos ativos (RF07): última leitura de cada ativo dos prédios do técnico ===== */
const ORDEM_ATIVO: Record<Nivel, number> = { critico: 0, atencao: 1, desconectado: 2, normal: 3 };
function EstadoAtivos({ ativos, carregado }: { ativos: AtivoCampo[]; carregado: boolean }) {
  const lista = ativos.slice().sort((a, b) => ORDEM_ATIVO[a.estado] - ORDEM_ATIVO[b.estado] || a.nome.localeCompare(b.nome));
  const foraDoNormal = lista.filter((a) => a.estado !== 'normal');
  const normais = lista.length - foraDoNormal.length;
  const item = (a: AtivoCampo) => (
    <li key={a.id}>
      <span className={'av lv-' + a.estado}><Icone n={iconeDoTipo(a.tipo)} /></span>
      <div className="t"><b>{a.nome}</b><small>{a.principal ? nomeMedicao(a.principal.medicao) + ' ' + valorLeitura(a.principal) + ' · ' + haQuanto(a.principal.em) : 'sem leitura · ' + haQuanto(a.ultimaComunicacao)}</small></div>
      <ChipNivel nivel={a.estado} />
    </li>
  );
  return (
    <section className="card m-ativos" aria-label="Estado dos ativos">
      <h3>Estado dos ativos</h3>
      {!lista.length ? <div className="empty">{carregado ? 'Nenhum ativo nos seus prédios.' : 'Carregando os ativos…'}</div> : (
        <>
          {foraDoNormal.length ? <ul className="plist">{foraDoNormal.map(item)}</ul> : <p className="cap m-ok"><Icone n="check" cls="xs" />Todos os ativos estão normais.</p>}
          {normais && foraDoNormal.length ? (
            <details className="det-mais m-normais">
              <summary>{normais + (normais === 1 ? ' ativo normal' : ' ativos normais')}</summary>
              <ul className="plist">{lista.filter((a) => a.estado === 'normal').map(item)}</ul>
            </details>
          ) : null}
        </>
      )}
    </section>
  );
}

/* ===== Alertas ===== */
function ListaAlertas({ d, abrir }: { d: Campo | null; abrir: (id: string) => void }) {
  const [filtro, setFiltro] = useState<Filtro>('all');
  const alertas = d?.alertas ?? [];
  const passa = (a: AlertaTela, f: Filtro) => f === 'all' || (f === 'andamento' ? a.situacao === 'CONFIRMADO' : a.situacao === 'PENDENTE');
  const lista = alertas.filter((a) => passa(a, filtro));
  let i = 0;
  return (
    <>
      <div className="m-topo"><h2>Alertas</h2><p className="lead">Do mais grave ao menos grave</p></div>
      <div className="mfilt" role="group" aria-label="Filtrar alertas">
        {([['all', 'Todos'], ['aguardando', 'Aguardando'], ['andamento', 'Em atendimento']] as [Filtro, string][]).map(([k, t]) => (
          <button key={k} className="stchip" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t}<span className="n">{alertas.filter((a) => passa(a, k)).length}</span></button>
        ))}
      </div>
      {lista.length ? (['critico', 'atencao', 'aviso'] as Secao[]).map((s) => {
        const da = lista.filter((a) => secaoDo(a) === s);
        if (!da.length) return null;
        return (
          <section key={s} className={'m-secao m-secao--' + s} aria-label={SECAO[s].plural + ': ' + SECAO[s].o}>
            <h3 className="m-secao-cab"><Icone n={SECAO[s].i} cls="sm" />{SECAO[s].plural}<span className="num">{da.length}</span><small>{SECAO[s].o}</small></h3>
            {da.map((a) => <CartaoAlerta key={a.id} a={a} i={i++} abrir={() => abrir(a.id)} />)}
          </section>
        );
      }) : (
        <div className="empty">{d ? (filtro === 'all' ? 'Nenhum alerta aberto nos seus prédios.' : 'Nenhum alerta neste filtro.') : 'Carregando a fila…'}</div>
      )}
    </>
  );
}

/* ===== Ficha do equipamento e atendimento ===== */
function Ficha({ id, versao, voltar, aviso, aoMudar }: { id: string; versao: number; voltar: () => void; aviso: (m: string) => void; aoMudar: () => void }) {
  const [f, setF] = useState<FichaAlerta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const { register, handleSubmit, reset, setFocus, formState: { errors } } = useForm<DadosResolucao>({ resolver: zodResolver(esquemaResolucao), defaultValues: { descricao: '', os: '' } });
  const pwa = usePwa();

  // Só a resposta do pedido mais recente vale (uma resposta lenta não sobrescreve a nova).
  const pedidoAtual = useRef(0);
  const carregar = useCallback(async () => {
    const n = ++pedidoAtual.current;
    const r = await buscarFicha(id);
    if (n !== pedidoAtual.current) return;
    setCarregando(false);
    if (r.ficha) { setF(r.ficha); setErro(''); return; }
    // Sem conexão, a ficha que já estava na tela continua; só avisa.
    setErro(r.erro === 'rede' ? 'Sem conexão com a plataforma. Tente de novo em instantes.' : 'Alerta não encontrado ou fora dos seus prédios.');
    if (r.erro === 'nao-encontrado') setF(null);
  }, [id]);
  useEffect(() => { setCarregando(true); setF(null); setErro(''); setRegistrando(false); void carregar(); }, [carregar]);
  // Mudança em tempo real (outro técnico, escalonamento, agravamento): recarrega sem piscar a tela.
  useEffect(() => { if (versao) void carregar(); }, [versao, carregar]);
  useEffect(() => { if (registrando) setFocus('descricao'); }, [registrando, setFocus]);

  const iniciar = async () => {
    setSalvando(true); setErro('');
    try {
      const r = await iniciarAtendimento(id);
      // Sem internet: a ação fica no aparelho e vai ao reconectar (sem duplicar).
      if (r.offline) aviso('Sem conexão: atendimento salvo no aparelho. Será enviado quando a conexão voltar.');
      else { aviso('Atendimento iniciado. O alerta está no seu nome.'); await carregar(); aoMudar(); }
    }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };
  const concluir = async (dados: DadosResolucao) => {
    setSalvando(true); setErro('');
    try {
      const r = await resolverAlerta(id, dados);
      reset(); setRegistrando(false);
      if (r.offline) aviso('Sem conexão: correção salva no aparelho. Será enviada quando a conexão voltar.');
      else { aviso('Correção registrada. Alerta resolvido.'); await carregar(); aoMudar(); }
    }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };

  if (carregando) return <div className="empty">Carregando a ficha…</div>;
  if (!f) return (<><button className="back" onClick={voltar}><Icone n="chevL" cls="sm" />Voltar aos alertas</button><div className="empty">{erro}</div></>);
  // Ação feita sem internet e ainda na fila: a ficha já mostra o novo estado, marcado como pendente.
  const pendente = pwa.acoes.some((x) => x.alertaId === f.alerta.id);
  const a = { ...f.alerta, situacao: situacaoComPendentes(f.alerta.id, f.alerta.situacao, pwa.acoes) }, at = f.ativo, l = f.limiar, aviso_ = a.categoria === 'aviso';
  const un = (u: string) => (u === 'C' ? '°C' : u === 'bool' ? '' : u);
  const limiteTxt = l && a.medicao === 'vazamento_detectado' ? 'Crítico quando o sensor detecta água no piso' : l ? [l.atencao !== null ? 'Atenção ' + (l.sentido === 'abaixo' ? 'abaixo de ' : 'a partir de ') + l.atencao.toLocaleString('pt-BR') : null, l.critico !== null ? 'Crítico ' + (l.sentido === 'abaixo' ? 'abaixo de ' : 'a partir de ') + l.critico.toLocaleString('pt-BR') : null].filter(Boolean).join(' · ') + (a.leitura ? ' ' + un(a.leitura.unidade) : '') : null;
  const leitura = textoLeitura(a);
  const r = leituraDoAlerta(f);

  return (
    <div className="m-ficha">
      <div className="m-ficha-topo">
        <button className="back" onClick={voltar}><Icone n="chevL" cls="sm" />Voltar aos alertas</button>
        <Rb icone="printer" label="Imprimir a ficha" cls="rb--sm" onClick={() => window.print()} />
      </div>
      <div className="m-ficha-cab">
        <div className="meta-chips">
          <SeloNatureza a={a} />
          <ChipSituacao s={a.situacao} />
          {pendente ? <span className="chip chip--plain"><Icone n="refresh" cls="sm" />Envio pendente</span> : null}
          {aviso_ ? <span className="chip chip--plain"><Icone n="megafone" cls="sm" />Aviso da gestão</span> : null}
          {a.escalonado && a.situacao !== 'PENDENTE' ? <span className="chip chip--esc"><Icone n="bell" cls="sm" />Escalonado</span> : null}
          <ContadorEscalonamento a={a} />
        </div>
        <h2>{tituloCurto(a.titulo)}</h2>
        <p className={'m-nivel m-nivel--' + secaoDo(a)}><Icone n={SECAO[secaoDo(a)].i} cls="xs" />{SECAO[secaoDo(a)].t + ' · ' + SECAO[secaoDo(a)].o}</p>
        <p className="m-ficha-onde">
          <b>{at.nome}</b>{' · ' + ([at.edificio, at.local, at.andar].filter(Boolean).join(' · ') || '—')}
          <small>{[at.codigo, at.tier1 ? 'Tier 1' : null, (aviso_ ? 'enviado ' : 'aberto ') + quando(a.criadoEm) + ' (' + haTempo(a.haMin) + ')', a.responsavel ? 'com ' + a.responsavel : a.situacao === 'PENDENTE' ? 'ninguém atendendo' : null].filter(Boolean).join(' · ')}</small>
        </p>
      </div>

      <dl className="tiles m-tiles">
        {aviso_ ? (
          <div className="wide"><dt>Aviso de {a.enviadoPor ?? 'Gestão'}</dt><dd>{a.mensagem}</dd></div>
        ) : r.disparo ? (
          <>
            <div><dt>No disparo</dt><dd className="num">{leitura ?? r.disparo}{r.limite ? <small className="fonte">limite {r.limite}</small> : null}</dd></div>
            <div><dt>Agora</dt><dd className="num">{r.agora ? r.agora.texto : '—'}<small className={'fonte' + (r.agora?.dentro ? ' fonte--ok' : '')}>{!r.agora ? 'sem leitura recente' : r.agora.falha ? 'falha de sensor' : r.agora.dentro === null ? quando(r.agora.em) : r.agora.dentro ? 'voltou ao normal' : 'ainda fora do limite'}</small></dd></div>
          </>
        ) : (
          <div className="wide"><dt>{a.medicao === 'comunicacao' ? 'Tempo sem leitura' : 'O que houve'}</dt><dd>{a.medicao === 'comunicacao' && a.leitura ? tempoSemLeitura(a.leitura.valor) : a.mensagem}</dd></div>
        )}
        {/* Cartão microSD: saúde do dispositivo, sem faixa configurada (o passo a passo vem abaixo). */}
        {aviso_ || a.medicao === 'cartao_sd' || a.medicao === 'falha_sensor' ? null : (
          <div className="wide">
            <dt>Faixa configurada</dt>
            <dd>{a.medicao === 'comunicacao' ? '3 ciclos sem leitura' : r.faixa ?? limiteTxt ?? '—'}<small className="fonte">{a.medicao === 'comunicacao' ? 'Regra de comunicação (RF07)' : l?.fonte ?? ''}</small></dd>
            {r.criticoPorTempo ? <dd className="m-tempo"><Icone n="bell" cls="xs" />Crítico por tempo: sem atendimento no prazo (o valor está na faixa de atenção).</dd> : null}
          </div>
        )}
      </dl>

      {a.situacao !== 'RESOLVIDO' && !aviso_ ? (() => {
        const c = CONTINGENCIA[a.medicao] ?? CONTINGENCIA_MEDICAO;
        return (
          <details className="card m-contingencia det-mais" open={!!CONTINGENCIA[a.medicao]} aria-label="O que fazer agora">
            <summary><Icone n="wrench" cls="sm" />O que fazer agora</summary>
            <ol>{c.passos.map((p) => <li key={p}>{p}</li>)}</ol>
            <p className="cap"><Icone n="info" cls="xs" /> {c.enquanto}</p>
          </details>
        );
      })() : null}

      {a.situacao === 'CONFIRMADO' && registrando ? (
        <section className="card m-form m-form--edicao" aria-label="Registrar correção">
          <h3>Registrar correção</h3>
          <form id="form-correcao" noValidate onSubmit={handleSubmit(concluir)} className="form-col">
            <label className="fld">
              <span>O que foi feito</span>
              <textarea className="inp inp--area" rows={4} placeholder="Ex.: limpeza do filtro e ajuste do setpoint para 24 °C" {...register('descricao')} aria-invalid={!!errors.descricao} disabled={salvando} />
              {errors.descricao ? <span className="fld-erro" role="alert">{errors.descricao.message}</span> : null}
            </label>
            <label className="fld">
              <span>Nº da OS no sistema da JLL</span>
              <input className="inp" placeholder="Ex.: OS-2026-0042" autoCapitalize="characters" {...register('os')} aria-invalid={!!errors.os} disabled={salvando} />
              {errors.os ? <span className="fld-erro" role="alert">{errors.os.message}</span> : null}
            </label>
            <p className="cap" style={{ margin: 0 }}><Icone n="info" cls="xs" /> A OS continua no sistema da JLL; aqui fica só a referência.</p>
          </form>
        </section>
      ) : null}

      {a.situacao === 'RESOLVIDO' ? (
        <section className="card m-form" aria-label="Correção registrada">
          <h3>Correção registrada</h3>
          {pendente && !a.nota ? <p style={{ margin: 0 }}>Correção salva no aparelho. Será enviada quando a conexão voltar.</p> : null}
          {a.nota?.os ? <p style={{ margin: 0 }}><b>OS JLL:</b> {a.nota.os}</p> : null}
          {a.nota?.descricao ? <p style={{ margin: 0 }}>{a.nota.descricao}</p> : null}
          {a.resolvidoEm ? <small className="cap">Resolvido {quando(a.resolvidoEm)}</small> : null}
        </section>
      ) : null}

      <details className="card m-hist det-mais" aria-label="Histórico do atendimento">
        <summary>{'Histórico do atendimento (' + f.historico.length + ')'}</summary>
        <ul className="tl">
          {f.historico.map((h, i) => <li key={i}>{h.texto}<small>{quando(h.em) + ' · ' + h.por + (h.detalhe ? ' · ' + h.detalhe : '')}</small></li>)}
        </ul>
      </details>

      {r.outras.length ? (
        <details className="card m-hist det-mais" aria-label="Outras leituras do ativo">
          <summary>{'Outras leituras do ativo (' + r.outras.length + ')'}</summary>
          <ul className="plist">
            {agruparEixos(r.outras).map((x) => (
              <li key={x.medicao}><div className="t"><b>{nomeMedicao(x.medicao) + ': ' + valorLeitura(x)}</b><small>{(x.eixos ? 'eixos ' + x.eixos + ' · ' : '') + x.sensor + ' · ' + quando(x.em)}</small></div><Estado a={LEITURA[x.status]} /></li>
            ))}
          </ul>
        </details>
      ) : null}

      {f.anteriores.length ? (
        <details className="card m-hist det-mais" aria-label="Ocorrências anteriores do ativo">
          <summary>{'Ocorrências anteriores do ativo (' + f.anteriores.length + ')'}</summary>
          <ul className="plist">
            {f.anteriores.map((o) => (
              <li key={o.id}><span className={'av lv-' + o.nivel}><Icone n={LVL[o.nivel].i} /></span><div className="t"><b>{o.titulo}</b><small>{SIT[o.situacao] + ' · ' + quando(o.criadoEm) + (o.nota?.os ? ' · OS ' + o.nota.os : '')}</small></div></li>
            ))}
          </ul>
        </details>
      ) : null}

      {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
      {a.situacao === 'RESOLVIDO' ? null : <div className="m-cta">
        {a.situacao === 'PENDENTE' ? (
          <button className="btn btn--cta m-confirmar" onClick={iniciar} disabled={salvando}><Icone n="wrench" cls="sm" />{salvando ? 'Salvando…' : 'Confirmar atendimento'}</button>
        ) : a.situacao === 'CONFIRMADO' ? (
          registrando
            ? <button className="btn btn--cta" type="submit" form="form-correcao" disabled={salvando}><Icone n="check" cls="sm" />{salvando ? 'Salvando…' : 'Concluir atendimento'}</button>
            : <button className="btn btn--cta" onClick={() => setRegistrando(true)}><Icone n="check" cls="sm" />Registrar correção</button>
        ) : null}
      </div>}
    </div>
  );
}

/* ===== Conta ===== */
function Conta({ d, usuario }: { d: Campo | null; usuario: Usuario }) {
  const pwa = usePwa();
  return (
    <>
      <div className="m-topo"><h2>Conta</h2></div>
      <section className="card m-conta" style={{ '--i': 0 } as CSSProperties}>
        <span className="avatar">{usuario.iniciais}</span>
        <div><b>{usuario.nome}</b><span className="cap">{usuario.nomePerfil}</span><span className="cap">Equipe de manutenção</span></div>
      </section>
      <dl className="tiles m-tiles">
        <div className="wide"><dt>E-mail institucional</dt><dd>{usuario.email}</dd></div>
        <div className="wide"><dt>Perfil de acesso</dt><dd>Técnico · alertas e atendimento</dd></div>
        <div className="wide"><dt>Prédios sob sua responsabilidade</dt><dd>{(d?.predios ?? []).join(', ') || '—'}</dd></div>
      </dl>
      {pwa.podeInstalar ? <button className="btn btn--accent m-bloco" onClick={() => void instalarApp()}><Icone n="download" cls="sm" />Instalar o app no celular</button> : null}
      <a href="/seguranca" className="btn m-bloco" style={{ justifyContent: 'center', textDecoration: 'none' }}>Segurança da conta (2FA)</a>
      <button className="btn btn--dark m-bloco" onClick={() => void sair()}><Icone n="logout" cls="sm" />Sair</button>
    </>
  );
}

export function TelaCampo({ d, usuario, aba, alerta, versao, ir, voltar, abrir, recarregar, aviso }: {
  d: Campo | null; usuario: Usuario; aba: AbaCampo; alerta: string | null; versao: number; voltar: () => void;
  ir: (a: AbaCampo) => void; abrir: (id: string) => void; recarregar: () => void; aviso: (m: string) => void;
}) {
  return (
    <div className="m-app">
      {alerta ? <Ficha id={alerta} versao={versao} voltar={voltar} aviso={aviso} aoMudar={recarregar} />
        : aba === 'alertas' ? <ListaAlertas d={d} abrir={abrir} />
        : aba === 'conta' ? <Conta d={d} usuario={usuario} />
        : <Inicio d={d} usuario={usuario} ir={ir} abrir={abrir} />}
    </div>
  );
}
