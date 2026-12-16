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
import { useIdioma } from './IdiomaProvider';

type T = (s: string) => string;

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
      'Desligue o ESP32 e reencaixe o cartão microSD.',
      'Ligue de novo. O visor (LCD) deve mostrar "SD: OK".',
      'Se o aviso voltar, troque o cartão (formatado em FAT32) e confira a fonte e o cabo.',
      'Se o visor mostrar "SD: DESATIVADO", aperte o botão EN depois de corrigir.',
    ],
    enquanto: 'As leituras continuam chegando pela rede. O aviso some sozinho após 5 min com o cartão estável.',
  },
  comunicacao: {
    passos: [
      'Confira se o ESP32 está ligado, com os LEDs acesos.',
      'Se a rede Wi-Fi mudou, segure o botão do ESP32 por 10 s e escolha a nova rede.',
      'Se continuar sem enviar, desligue e ligue o ESP32.',
    ],
    enquanto: 'Nada se perde: o cartão microSD guarda as leituras e o ESP32 envia tudo quando a rede voltar. O aviso some sozinho.',
  },
  falha_sensor: {
    passos: [
      'Confira o cabo e o conector do sensor no ESP32. Fio solto é a causa mais comum.',
      'Abra "Outras leituras do ativo" e veja qual medição está com falha.',
      'Se o cabo estiver firme, desligue e ligue o ESP32. Se continuar, troque o sensor.',
    ],
    enquanto: 'Enquanto isso, este sensor não entra nos totais nem dispara alerta. O aviso some na primeira leitura válida.',
  },
};
/** Alertas de medição: o atendimento quando o técnico não pode resolver na hora. */
const CONTINGENCIA_MEDICAO = {
  passos: [
    'Confirme o atendimento: a equipe fica sabendo que você está no local.',
    'Veja em "Agora" se a leitura ainda está fora do limite. Se voltou ao normal, registre o que viu.',
    'Se a leitura deu um salto brusco, confira o sensor antes do equipamento.',
    'Se não der para resolver agora, avise a gestão. Ao concluir, registre a correção com o nº da OS da JLL.',
  ],
  enquanto: 'Atenção sem atendimento no prazo vira Crítico e o buzzer do ESP32 toca.',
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
const linhaSituacao = (a: AlertaTela, t: T) => t(a.situacao === 'PENDENTE' ? 'Sem confirmação' : SIT[a.situacao]) + ' · ' + t(haTempo(a.haMin));

function ChipSituacao({ s }: { s: AlertaTela['situacao'] }) {
  const { t } = useIdioma();
  const cls = s === 'PENDENTE' ? 'sit--aberto' : s === 'CONFIRMADO' ? 'sit--andamento' : 'sit--resolvido';
  return <span className={'chip ' + cls}><Icone n={s === 'PENDENTE' ? 'bell' : s === 'CONFIRMADO' ? 'wrench' : 'check'} cls="sm" />{t(SIT[s])}</span>;
}

/** Cartão do alerta: ícone da categoria, ativo, anomalia e a situação. Toque abre a ficha. */
function CartaoAlerta({ a, i, abrir, comNivel = false }: { a: AlertaTela; i: number; abrir: () => void; comNivel?: boolean }) {
  const { t } = useIdioma();
  const s = secaoDo(a);
  const pendente = usePwa().acoes.some((x) => x.alertaId === a.id);
  return (
    <div className={'acard m-card acard--click acard--' + s} style={{ '--i': i } as CSSProperties} role="button" tabIndex={0} data-alerta={a.id}
      aria-label={t(t(SECAO[s].t) + ': ' + t(tituloCurto(a.titulo)) + ', ' + a.ativo + '. ' + linhaSituacao(a, t) + '. Abrir a ficha.')}
      onClick={abrir} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } }}>
      <div className="row">
        <span className={'ic ' + s} aria-hidden="true"><Icone n={iconeDaCategoria(a.categoria)} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          {comNivel ? <span className={'m-nivel m-nivel--' + s}><Icone n={SECAO[s].i} cls="xs" />{t(SECAO[s].t) + ' · ' + t(SECAO[s].o)}</span> : null}
          <b>{t(tituloCurto(a.titulo))}</b>
          <SeloNatureza a={a} />
          <small>{a.ativo + (a.hvac && s !== 'aviso' ? t(' · climatização') : '')}</small>
          <small className={'m-sit' + (a.situacao === 'CONFIRMADO' ? ' m-sit--and' : '')}>{linhaSituacao(a, t) + (a.escalonado && (a.situacao !== 'PENDENTE' || pendente) ? t(' · escalonado') : '') + (pendente ? t(' · envio pendente') : '')}</small>
          {/* Atendimento já confirmado sem internet (envio pendente): o contador some, como no servidor. */}
          {pendente ? null : <ContadorEscalonamento a={a} />}
        </div>
        <span className="rb rb--line rb--sm" aria-hidden="true"><Icone n="arrowR" cls="sm" /></span>
      </div>
    </div>
  );
}

/** Contagem por nível, na mesma ordem e com as mesmas palavras da lista. */
function ResumoNiveis({ alertas }: { alertas: AlertaTela[] }) {
  const { t } = useIdioma();
  const n = (s: Secao) => alertas.filter((a) => secaoDo(a) === s).length;
  return (
    <div className="m-niveis" role="group" aria-label={t('Fila por nível')}>
      {(['critico', 'atencao', 'aviso'] as Secao[]).map((s) => (
        <span key={s} className={'m-niv m-niv--' + s + (n(s) ? '' : ' m-niv--zero')}><Icone n={SECAO[s].i} cls="xs" /><b className="num">{n(s)}</b>{t(n(s) === 1 ? SECAO[s].t : SECAO[s].plural)}</span>
      ))}
    </div>
  );
}

/* ===== Início ===== */
function Inicio({ d, usuario, ir, abrir, versao }: { d: Campo | null; usuario: Usuario; ir: (a: AbaCampo) => void; abrir: (id: string) => void; versao: number }) {
  const alertas = d?.alertas ?? [];
  const pendentes = alertas.filter((a) => a.situacao === 'PENDENTE');
  const andamento = alertas.length - pendentes.length;
  // A lista já vem do mais crítico ao menos crítico; o próximo é o primeiro ainda sem atendimento.
  const proximo = pendentes[0] ?? alertas[0] ?? null;
  const predios = (d?.predios ?? []).join(', ');
  const { t } = useIdioma();
  return (
    <>
      <div className="m-topo">
        <h2>{t('Olá, ')}{primeiroNome(usuario)}</h2>
        <p className="lead">{t((predios || t('Equipe de manutenção')) + ' · sincronizado ' + (d ? haQuanto(d.atualizadoEm) : 'agora'))}</p>
      </div>
      {d && !(d.predios ?? []).length ? <div className="empty">{t('Nenhum prédio está sob a sua responsabilidade. Fale com a gestão de facilities.')}</div> : (
        <>
          <section className="card card--dark m-kpi" style={{ '--i': 0 } as CSSProperties}>
            <div className="m-kpi-topo">
              <span className="tag tag--dark">{t('Pendentes na sua fila')}</span>
            </div>
            <div className="big num">{d ? pendentes.length : '—'}</div>
            <div className="cap">
              {t(!d ? 'Carregando a fila…' : pendentes.length ? 'aguardando atendimento' : 'Nenhum alerta aguardando. Bom trabalho.')}
              {andamento ? t(' · ' + andamento + ' em atendimento') : ''}
            </div>
          </section>
          {alertas.length ? <ResumoNiveis alertas={alertas} /> : null}
          {proximo ? (
            <>
              <div className="cap m-rotulo">{t('Comece por aqui')}</div>
              <CartaoAlerta a={proximo} i={1} abrir={() => abrir(proximo.id)} comNivel />
            </>
          ) : null}
          <button className="btn btn--accent m-bloco" onClick={() => ir('alertas')}>{t('Ver alertas')} <Icone n="arrowR" cls="sm" /></button>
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
  const { t } = useIdioma();
  const item = (a: AtivoCampo) => (
    <li key={a.id}>
      <span className={'av lv-' + a.estado}><Icone n={iconeDoTipo(a.tipo)} /></span>
      <div className="t"><b>{a.nome}</b><small>{a.principal ? t(nomeMedicao(a.principal.medicao)) + ' ' + t(valorLeitura(a.principal)) + ' · ' + t(haQuanto(a.principal.em)) : t('sem leitura · ' + t(haQuanto(a.ultimaComunicacao)))}</small></div>
      <ChipNivel nivel={a.estado} />
    </li>
  );
  return (
    <section className="card m-ativos" aria-labelledby="m-ativos-tit">
      <h3 id="m-ativos-tit">{t('Estado dos ativos')}</h3>
      {!lista.length ? <div className="empty" role={carregado ? undefined : 'status'}>{t(carregado ? 'Nenhum ativo nos seus prédios.' : 'Carregando os ativos…')}</div> : (
        <>
          {foraDoNormal.length ? <ul className="plist">{foraDoNormal.map(item)}</ul> : <p className="cap m-ok"><Icone n="check" cls="xs" />{t('Todos os ativos estão normais.')}</p>}
          {normais && foraDoNormal.length ? (
            <details className="det-mais m-normais">
              <summary>{normais + ' ' + t(normais === 1 ? 'ativo normal' : 'ativos normais')}</summary>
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
  const { t } = useIdioma();
  const [filtro, setFiltro] = useState<Filtro>('all');
  const alertas = d?.alertas ?? [];
  const passa = (a: AlertaTela, f: Filtro) => f === 'all' || (f === 'andamento' ? a.situacao === 'CONFIRMADO' : a.situacao === 'PENDENTE');
  const lista = alertas.filter((a) => passa(a, filtro));
  let i = 0;
  return (
    <>
      <div className="m-topo"><h2>{t('Alertas')}</h2><p className="lead">{t('Do mais grave ao menos grave')}</p></div>
      <div className="mfilt" role="group" aria-label={t('Filtrar alertas')}>
        {([['all', 'Todos'], ['aguardando', 'Aguardando'], ['andamento', 'Em atendimento']] as [Filtro, string][]).map(([k, rotulo]) => (
          <button key={k} className="stchip" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t(rotulo)}<span className="n">{alertas.filter((a) => passa(a, k)).length}</span></button>
        ))}
      </div>
      {lista.length ? (['critico', 'atencao', 'aviso'] as Secao[]).map((s) => {
        const da = lista.filter((a) => secaoDo(a) === s);
        if (!da.length) return null;
        return (
          <section key={s} className={'m-secao m-secao--' + s} aria-labelledby={'m-secao-' + s}>
            <h3 className="m-secao-cab" id={'m-secao-' + s}><Icone n={SECAO[s].i} cls="sm" />{t(SECAO[s].plural)}<span className="num">{da.length}</span><small>{t(SECAO[s].o)}</small></h3>
            {da.map((a) => <CartaoAlerta key={a.id} a={a} i={i++} abrir={() => abrir(a.id)} />)}
          </section>
        );
      }) : (
        <div className="empty" role="status">{t(d ? (filtro === 'all' ? 'Nenhum alerta aberto nos seus prédios.' : 'Nenhum alerta neste filtro.') : 'Carregando a fila…')}</div>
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
  const { t } = useIdioma();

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
  // Foco: ao abrir a ficha vai para o título; depois de uma ação, para o próximo botão (o anterior some).
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const focada = useRef('');
  useEffect(() => { if (f && focada.current !== id) { focada.current = id; tituloRef.current?.focus(); } }, [f, id]);
  const focarProximo = () => requestAnimationFrame(() => (ctaRef.current?.querySelector('button') ?? tituloRef.current)?.focus());

  const iniciar = async () => {
    setSalvando(true); setErro('');
    try {
      const r = await iniciarAtendimento(id);
      // Sem internet: a ação fica no aparelho e vai ao reconectar (sem duplicar).
      if (r.offline) aviso('Atendimento salvo offline. Será enviado ao reconectar.');
      else { aviso('Atendimento confirmado. O alerta está no seu nome.'); await carregar(); aoMudar(); focarProximo(); }
    }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };
  const concluir = async (dados: DadosResolucao) => {
    setSalvando(true); setErro('');
    try {
      const r = await resolverAlerta(id, dados);
      reset(); setRegistrando(false);
      if (r.offline) aviso('Correção salva offline. Será enviada ao reconectar.');
      else { aviso('Correção registrada. Alerta resolvido.'); await carregar(); aoMudar(); focarProximo(); }
    }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };

  if (carregando) return <div className="empty" role="status">{t('Carregando a ficha…')}</div>;
  if (!f) return (<><button className="back" onClick={voltar}><Icone n="chevL" cls="sm" />{t('Voltar aos alertas')}</button><div className="empty" role="alert">{t(erro)}</div></>);
  // Ação feita sem internet e ainda na fila: a ficha já mostra o novo estado, marcado como pendente.
  const pendente = pwa.acoes.some((x) => x.alertaId === f.alerta.id);
  const a = { ...f.alerta, situacao: situacaoComPendentes(f.alerta.id, f.alerta.situacao, pwa.acoes) }, at = f.ativo, l = f.limiar, aviso_ = a.categoria === 'aviso';
  const un = (u: string) => (u === 'C' ? '°C' : u === 'bool' ? '' : u);
  // Cada parte da faixa passa por t() separada ("Atenção a partir de 25", "Crítico a partir de 30").
  const limiteTxt = l && a.medicao === 'vazamento_detectado' ? t('Crítico quando o sensor detecta água no piso') : l ? [l.atencao !== null ? t('Atenção ' + (l.sentido === 'abaixo' ? 'abaixo de ' : 'a partir de ') + l.atencao.toLocaleString('pt-BR')) : null, l.critico !== null ? t('Crítico ' + (l.sentido === 'abaixo' ? 'abaixo de ' : 'a partir de ') + l.critico.toLocaleString('pt-BR')) : null].filter(Boolean).join(' · ') + (a.leitura ? ' ' + un(a.leitura.unidade) : '') : null;
  const leitura = textoLeitura(a);
  const r = leituraDoAlerta(f);

  return (
    <div className="m-ficha">
      <div className="m-ficha-topo">
        <button className="back" onClick={voltar}><Icone n="chevL" cls="sm" />{t('Voltar aos alertas')}</button>
        <Rb icone="printer" label="Imprimir a ficha" cls="rb--sm" onClick={() => window.print()} />
      </div>
      <div className="m-ficha-cab">
        <div className="meta-chips">
          <SeloNatureza a={a} />
          <ChipSituacao s={a.situacao} />
          {pendente ? <span className="chip chip--plain"><Icone n="refresh" cls="sm" />{t('Envio pendente')}</span> : null}
          {aviso_ ? <span className="chip chip--plain"><Icone n="megafone" cls="sm" />{t('Aviso da gestão')}</span> : null}
          {a.escalonado && a.situacao !== 'PENDENTE' ? <span className="chip chip--esc"><Icone n="bell" cls="sm" />{t('Escalonado')}</span> : null}
          <ContadorEscalonamento a={a} />
        </div>
        <h2 ref={tituloRef} tabIndex={-1}>{t(tituloCurto(a.titulo))}</h2>
        <p className={'m-nivel m-nivel--' + secaoDo(a)}><Icone n={SECAO[secaoDo(a)].i} cls="xs" />{t(SECAO[secaoDo(a)].t) + ' · ' + t(SECAO[secaoDo(a)].o)}</p>
        <p className="m-ficha-onde">
          <b>{at.nome}</b>{' · ' + ([at.edificio, at.local, at.andar].filter(Boolean).join(' · ') || '—')}
          <small>{[at.codigo, at.tier1 ? t('Tier 1') : null, t(aviso_ ? 'enviado' : 'aberto') + ' ' + t(quando(a.criadoEm)) + ' (' + t(haTempo(a.haMin)) + ')', a.responsavel ? t('com') + ' ' + a.responsavel : a.situacao === 'PENDENTE' ? t('ninguém atendendo') : null].filter(Boolean).join(' · ')}</small>
        </p>
      </div>

      <dl className="tiles m-tiles">
        {aviso_ ? (
          <div className="wide"><dt>{t('Aviso de ')}{a.enviadoPor ?? t('Gestão')}</dt><dd>{a.mensagem}</dd></div>
        ) : r.disparo ? (
          <>
            <div><dt>{t('No disparo')}</dt><dd className="num">{t(leitura ?? r.disparo ?? '')}{r.limite ? <small className="fonte">{t('limite ')}{t(r.limite)}</small> : null}</dd></div>
            <div><dt>{t('Agora')}</dt><dd className="num">{r.agora ? t(r.agora.texto) : '—'}<small className={'fonte' + (r.agora?.dentro ? ' fonte--ok' : '')}>{t(!r.agora ? 'sem leitura recente' : r.agora.falha ? 'falha de sensor' : r.agora.dentro === null ? quando(r.agora.em) : r.agora.dentro ? 'voltou ao normal' : 'ainda fora do limite')}</small></dd></div>
          </>
        ) : (
          <div className="wide"><dt>{t(a.medicao === 'comunicacao' ? 'Tempo sem leitura' : 'O que houve')}</dt><dd>{t(a.medicao === 'comunicacao' && a.leitura ? tempoSemLeitura(a.leitura.valor) : a.mensagem)}</dd></div>
        )}
        {/* Cartão microSD: saúde do dispositivo, sem faixa configurada (o passo a passo vem abaixo). */}
        {aviso_ || a.medicao === 'cartao_sd' || a.medicao === 'falha_sensor' ? null : (
          <div className="wide">
            <dt>{t('Faixa configurada')}</dt>
            {/* Faixa "Atenção ≥ 25 °C · Crítico ≥ 30 °C": cada parte passa por t() separada. */}
            <dd>{a.medicao === 'comunicacao' ? t('3 ciclos sem leitura') : r.faixa ? r.faixa.split(' · ').map(t).join(' · ') : limiteTxt ?? '—'}<small className="fonte">{t(a.medicao === 'comunicacao' ? 'Regra de comunicação (RF07)' : l?.fonte ?? '')}</small></dd>
            {r.criticoPorTempo ? <dd className="m-tempo"><Icone n="bell" cls="xs" />{t('Crítico por tempo: sem atendimento no prazo (o valor está na faixa de atenção).')}</dd> : null}
          </div>
        )}
      </dl>


      {a.situacao !== 'RESOLVIDO' && !aviso_ ? (() => {
        const c = CONTINGENCIA[a.medicao] ?? CONTINGENCIA_MEDICAO;
        return (
          <details className="card m-contingencia det-mais" open={!!CONTINGENCIA[a.medicao]}>
            <summary><Icone n="wrench" cls="sm" />{t('O que fazer agora')}</summary>
            <ol>{c.passos.map((p) => <li key={p}>{t(p)}</li>)}</ol>
            <p className="cap"><Icone n="info" cls="xs" /> {t(c.enquanto)}</p>
          </details>
        );
      })() : null}

      {a.situacao === 'CONFIRMADO' && registrando ? (
        <section className="card m-form m-form--edicao" aria-labelledby="m-correcao-tit">
          <h3 id="m-correcao-tit">{t('Registrar correção')}</h3>
          <form id="form-correcao" noValidate onSubmit={handleSubmit(concluir)} className="form-col">
            <label className="fld">
              <span>{t('O que foi feito')}</span>
              <textarea className="inp inp--area" rows={4} placeholder={t('Ex.: limpeza do filtro e ajuste do setpoint para 24 °C')} {...register('descricao')} aria-invalid={!!errors.descricao} aria-describedby={errors.descricao ? 'erro-descricao' : undefined} disabled={salvando} />
              {errors.descricao ? <span className="fld-erro" id="erro-descricao" role="alert">{t(errors.descricao.message ?? '')}</span> : null}
            </label>
            <label className="fld">
              <span>{t('Nº da OS no sistema da JLL')}</span>
              <input className="inp" placeholder={t('Ex.: OS-2026-0042')} autoCapitalize="characters" {...register('os')} aria-invalid={!!errors.os} aria-describedby={errors.os ? 'erro-os' : 'dica-os'} disabled={salvando} />
              {errors.os ? <span className="fld-erro" id="erro-os" role="alert">{t(errors.os.message ?? '')}</span> : null}
            </label>
            <p className="cap" id="dica-os" style={{ margin: 0 }}><Icone n="info" cls="xs" /> {t('A OS continua no sistema da JLL; aqui fica só a referência.')}</p>
          </form>
        </section>
      ) : null}

      {a.situacao === 'RESOLVIDO' ? (
        <section className="card m-form" aria-labelledby="m-registrada-tit">
          <h3 id="m-registrada-tit">{t('Correção registrada')}</h3>
          {pendente && !a.nota ? <p style={{ margin: 0 }}>{t('Correção salva no aparelho. Será enviada quando a conexão voltar.')}</p> : null}
          {a.nota?.os ? <p style={{ margin: 0 }}><b>{t('OS JLL:')}</b> {a.nota.os}</p> : null}
          {a.nota?.descricao ? <p style={{ margin: 0 }}>{a.nota.descricao}</p> : null}
          {a.resolvidoEm ? <small className="cap">{t('Resolvido ')}{t(quando(a.resolvidoEm))}</small> : null}
        </section>
      ) : null}

      <details className="card m-hist det-mais">
        <summary>{t('Histórico do atendimento (' + f.historico.length + ')')}</summary>
        <ul className="tl">
          {f.historico.map((h, i) => <li key={i}>{t(h.texto)}<small>{t(quando(h.em)) + ' · ' + t(h.por) + (h.detalhe ? ' · ' + t(h.detalhe) : '')}</small></li>)}
        </ul>
      </details>

      {r.outras.length ? (
        <details className="card m-hist det-mais">
          <summary>{t('Outras leituras do ativo (' + r.outras.length + ')')}</summary>
          <ul className="plist">
            {agruparEixos(r.outras).map((x) => (
              <li key={x.medicao}><div className="t"><b>{t(nomeMedicao(x.medicao)) + ': ' + t(valorLeitura(x))}</b><small>{(x.eixos ? t('eixos ' + x.eixos) + ' · ' : '') + x.sensor + ' · ' + t(quando(x.em))}</small></div><Estado a={LEITURA[x.status]} /></li>
            ))}
          </ul>
        </details>
      ) : null}

      {f.anteriores.length ? (
        <details className="card m-hist det-mais">
          <summary>{t('Ocorrências anteriores do ativo (' + f.anteriores.length + ')')}</summary>
          <ul className="plist">
            {f.anteriores.map((o) => (
              <li key={o.id}><span className={'av lv-' + o.nivel}><Icone n={LVL[o.nivel].i} /></span><div className="t"><b>{t(o.titulo)}</b><small>{t(SIT[o.situacao]) + ' · ' + t(quando(o.criadoEm)) + (o.nota?.os ? t(' · OS ' + o.nota.os) : '')}</small></div></li>
            ))}
          </ul>
        </details>
      ) : null}

      {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{t(erro)}</div> : null}
      {a.situacao === 'RESOLVIDO' ? null : <div className="m-cta" ref={ctaRef}>
        {a.situacao === 'PENDENTE' ? (
          <button className="btn btn--cta m-confirmar" onClick={iniciar} disabled={salvando}><Icone n="wrench" cls="sm" />{t(salvando ? 'Salvando…' : 'Confirmar atendimento')}</button>
        ) : a.situacao === 'CONFIRMADO' ? (
          registrando
            ? <button className="btn btn--cta" type="submit" form="form-correcao" disabled={salvando}><Icone n="check" cls="sm" />{t(salvando ? 'Salvando…' : 'Concluir atendimento')}</button>
            : <button className="btn btn--cta" onClick={() => setRegistrando(true)}><Icone n="check" cls="sm" />{t('Registrar correção')}</button>
        ) : null}
      </div>}
    </div>
  );
}

/* ===== Conta ===== */
function Conta({ d, usuario }: { d: Campo | null; usuario: Usuario }) {
  const pwa = usePwa();
  const { t } = useIdioma();
  return (
    <>
      <div className="m-topo"><h2>{t('Conta')}</h2></div>
      <section className="card m-conta" style={{ '--i': 0 } as CSSProperties}>
        <span className="avatar" aria-hidden="true">{usuario.iniciais}</span>
        <div><b>{usuario.nome}</b><span className="cap">{t(usuario.nomePerfil)}</span><span className="cap">{t('Equipe de manutenção')}</span></div>
      </section>
      <dl className="tiles m-tiles">
        <div className="wide"><dt>{t('E-mail institucional')}</dt><dd>{usuario.email}</dd></div>
        <div className="wide"><dt>{t('Perfil de acesso')}</dt><dd>{t('Técnico · alertas e atendimento')}</dd></div>
        <div className="wide"><dt>{t('Prédios sob sua responsabilidade')}</dt><dd>{(d?.predios ?? []).join(', ') || '—'}</dd></div>
      </dl>
      {pwa.podeInstalar ? <button className="btn btn--accent m-bloco" onClick={() => void instalarApp()}><Icone n="download" cls="sm" />{t('Instalar o app no celular')}</button> : null}
      <a href="/seguranca" className="btn m-bloco" style={{ justifyContent: 'center', textDecoration: 'none' }}>{t('Segurança da conta')}</a>
      <button className="btn btn--dark m-bloco" onClick={() => void sair()}><Icone n="logout" cls="sm" />{t('Sair')}</button>
    </>
  );
}

export function TelaCampo({ d, usuario, aba, alerta, versao, ir, voltar, abrir, recarregar, aviso }: {
  d: Campo | null; usuario: Usuario; aba: AbaCampo; alerta: string | null; versao: number; voltar: () => void;
  ir: (a: AbaCampo) => void; abrir: (id: string) => void; recarregar: () => void; aviso: (m: string) => void;
}) {
  // Ao voltar da ficha, o foco volta ao cartão do alerta que estava aberto (se ele ainda estiver na lista).
  const ultimo = useRef<string | null>(null);
  useEffect(() => {
    if (alerta) { ultimo.current = alerta; return; }
    if (!ultimo.current) return;
    document.querySelector<HTMLElement>('[data-alerta="' + CSS.escape(ultimo.current) + '"]')?.focus();
    ultimo.current = null;
  }, [alerta]);
  return (
    <div className="m-app">
      {alerta ? <Ficha id={alerta} versao={versao} voltar={voltar} aviso={aviso} aoMudar={recarregar} />
        : aba === 'alertas' ? <ListaAlertas d={d} abrir={abrir} />
        : aba === 'conta' ? <Conta d={d} usuario={usuario} />
        : <Inicio d={d} usuario={usuario} ir={ir} abrir={abrir} versao={versao} />}
    </div>
  );
}
