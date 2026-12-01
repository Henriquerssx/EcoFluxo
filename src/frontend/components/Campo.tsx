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
import { ChipNivel, Estado, Icone, LEITURA, LVL, Rb, SIT, iconeDaCategoria, iconeDoTipo } from './ui';

export type AbaCampo = 'inicio' | 'alertas' | 'conta';
type Filtro = 'all' | 'critico' | 'atencao' | 'andamento';

/** Tempo sem leitura (em minutos, com fração): "40 s", "12 min", "1 h 05". */
const tempoSemLeitura = (min: number) => (min < 1 ? Math.max(1, Math.round(min * 60)) + ' s' : dur(Math.round(min)));
/** Leitura do alerta: no de comunicação, o valor é o tempo sem leitura; aviso da gestão não tem. */
const textoLeitura = (a: Pick<AlertaTela, 'categoria' | 'leitura'>) =>
  !a.leitura || a.categoria === 'aviso' ? null : a.categoria === 'comunicacao' ? 'sem leitura há ' + tempoSemLeitura(a.leitura.valor) : valorLeitura(a.leitura);

/** Linha curta da situação: "Sem confirmação · há 8 min" ou "Em atendimento · há 12 min". */
const haTempo = (min: number) => (min < 1 ? 'agora' : 'há ' + dur(min));
const linhaSituacao = (a: AlertaTela) => (a.situacao === 'PENDENTE' ? 'Sem confirmação' : SIT[a.situacao]) + ' · ' + haTempo(a.haMin);

function ChipSituacao({ s }: { s: AlertaTela['situacao'] }) {
  const cls = s === 'PENDENTE' ? 'sit--aberto' : s === 'CONFIRMADO' ? 'sit--andamento' : 'sit--resolvido';
  return <span className={'chip ' + cls}><Icone n={s === 'PENDENTE' ? 'bell' : s === 'CONFIRMADO' ? 'wrench' : 'check'} cls="sm" />{SIT[s]}</span>;
}

/** Cartão do alerta: ícone da categoria, ativo, anomalia e a situação. Toque abre a ficha. */
function CartaoAlerta({ a, i, abrir }: { a: AlertaTela; i: number; abrir: () => void }) {
  return (
    <article className="acard m-card acard--click" style={{ '--i': i } as CSSProperties} role="button" tabIndex={0} aria-label={'Abrir a ficha: ' + a.ativo + ', ' + a.titulo}
      onClick={abrir} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } }}>
      <div className="row">
        <span className={'ic ' + a.nivel}><Icone n={iconeDaCategoria(a.categoria)} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>{a.ativo}</b>
          <small>{a.titulo}</small>
        </div>
        <span className="rb rb--line rb--sm" aria-hidden="true"><Icone n="arrowR" cls="sm" /></span>
      </div>
      <div className="meta">
        <span className="meta-chips">
          <ChipNivel nivel={a.nivel} />
          {a.tipo === 'aviso' || a.categoria === 'aviso' ? <span className="chip chip--plain"><Icone n="info" cls="sm" />Aviso</span> : null}
          {a.hvac && a.tipo !== 'aviso' ? <span className="chip chip--esc">HVAC</span> : null}
        </span>
        <small>{linhaSituacao(a)}</small>
      </div>
    </article>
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
              {!d ? 'Carregando a fila…' : pendentes.length ? 'alerta' + (pendentes.length === 1 ? '' : 's') + ' aguardando atendimento' : 'Nenhum alerta aguardando. Bom trabalho.'}
              {andamento ? ' · ' + andamento + ' em atendimento' : ''}
            </div>
          </section>
          {proximo ? (
            <>
              <div className="cap m-rotulo">Próximo atendimento sugerido</div>
              <CartaoAlerta a={proximo} i={1} abrir={() => abrir(proximo.id)} />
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
  return (
    <section className="card m-ativos" aria-label="Estado dos ativos">
      <h3>Estado dos ativos</h3>
      {lista.length ? (
        <ul className="plist">
          {lista.map((a) => (
            <li key={a.id}>
              <span className={'av lv-' + a.estado}><Icone n={iconeDoTipo(a.tipo)} /></span>
              <div className="t"><b>{a.nome}</b><small>{a.codigo + ' · ' + (a.principal ? nomeMedicao(a.principal.medicao) + ' ' + valorLeitura(a.principal) + ' · ' + haQuanto(a.principal.em) : 'sem leitura · ' + haQuanto(a.ultimaComunicacao))}</small></div>
              <ChipNivel nivel={a.estado} />
            </li>
          ))}
        </ul>
      ) : <div className="empty">{carregado ? 'Nenhum ativo nos seus prédios.' : 'Carregando os ativos…'}</div>}
    </section>
  );
}

/* ===== Alertas ===== */
function ListaAlertas({ d, abrir }: { d: Campo | null; abrir: (id: string) => void }) {
  const [filtro, setFiltro] = useState<Filtro>('all');
  const alertas = d?.alertas ?? [];
  const passa = (a: AlertaTela, f: Filtro) => f === 'all' || (f === 'andamento' ? a.situacao === 'CONFIRMADO' : a.nivel === f);
  const lista = alertas.filter((a) => passa(a, filtro));
  return (
    <>
      <div className="m-topo"><h2>Alertas</h2><p className="lead">Ocorrências que precisam de atenção</p></div>
      <div className="mfilt" role="group" aria-label="Filtrar alertas">
        {([['all', 'Todos'], ['critico', 'Crítico'], ['atencao', 'Atenção'], ['andamento', 'Em atendimento']] as [Filtro, string][]).map(([k, t]) => (
          <button key={k} className="stchip" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t}<span className="n">{alertas.filter((a) => passa(a, k)).length}</span></button>
        ))}
      </div>
      {lista.length ? lista.map((a, i) => <CartaoAlerta key={a.id} a={a} i={i} abrir={() => abrir(a.id)} />) : (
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
    try { await iniciarAtendimento(id); aviso('Atendimento iniciado. O alerta está no seu nome.'); await carregar(); aoMudar(); }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };
  const concluir = async (dados: DadosResolucao) => {
    setSalvando(true); setErro('');
    try { await resolverAlerta(id, dados); reset(); setRegistrando(false); aviso('Correção registrada. Alerta resolvido.'); await carregar(); aoMudar(); }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  };

  if (carregando) return <div className="empty">Carregando a ficha…</div>;
  if (!f) return (<><button className="back" onClick={voltar}><Icone n="chevL" cls="sm" />Voltar aos alertas</button><div className="empty">{erro}</div></>);
  const a = f.alerta, at = f.ativo, l = f.limiar, aviso_ = a.categoria === 'aviso';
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
        <div className="eyebrow">Ficha do equipamento</div>
        <h2>{at.nome}</h2>
        <div className="meta-chips">
          <ChipNivel nivel={a.nivel} /><ChipSituacao s={a.situacao} />
          {aviso_ ? <span className="chip chip--plain"><Icone n="megafone" cls="sm" />Aviso da gestão</span> : null}
          {a.escalonado ? <span className="chip chip--esc"><Icone n="bell" cls="sm" />Escalonado</span> : null}
        </div>
        <div className="cap">{(aviso_ ? 'Aviso enviado em ' : 'Alerta aberto em ') + quando(a.criadoEm) + ' (' + haTempo(a.haMin) + ')'}</div>
      </div>

      <dl className="tiles m-tiles">
        <div className="wide"><dt>Localização</dt><dd>{[at.edificio, at.local, at.andar].filter(Boolean).join(' · ') || '—'}<small className="fonte">{'Código ' + at.codigo + (at.dispositivo ? ' · dispositivo ' + at.dispositivo : '') + (at.tier1 ? ' · Tier 1' : '')}</small></dd></div>
        <div className="wide"><dt>{aviso_ ? 'Aviso' : 'Anomalia'}</dt><dd>{a.titulo}{aviso_ || !r.disparo ? <small className="fonte">{a.mensagem}</small> : null}</dd></div>
        {r.disparo ? (
          <>
            <div><dt>No disparo</dt><dd className="num">{leitura ?? r.disparo}{r.limite ? <small className="fonte">limite {r.limite}</small> : null}</dd></div>
            <div><dt>Agora</dt><dd className="num">{r.agora ? r.agora.texto : '—'}<small className={'fonte' + (r.agora?.dentro ? ' fonte--ok' : '')}>{!r.agora ? 'sem leitura recente' : r.agora.falha ? 'falha de sensor' : r.agora.dentro === null ? quando(r.agora.em) : r.agora.dentro ? 'voltou ao normal' : 'ainda fora do limite'}</small></dd></div>
          </>
        ) : (
          <div><dt>{aviso_ ? 'Enviado por' : a.categoria === 'comunicacao' ? 'Tempo sem leitura' : 'Leitura no disparo'}</dt><dd className={aviso_ ? '' : 'num'}>{aviso_ ? a.enviadoPor ?? 'Gestão' : a.categoria === 'comunicacao' && a.leitura ? tempoSemLeitura(a.leitura.valor) : '—'}</dd></div>
        )}
        <div><dt>Responsável</dt><dd>{a.responsavel ?? 'Ninguém ainda'}</dd></div>
        {aviso_ ? null : (
          <div className="wide"><dt>Faixa configurada</dt><dd>{a.categoria === 'comunicacao' ? '3 ciclos sem leitura' : r.faixa ?? limiteTxt ?? '—'}<small className="fonte">{a.categoria === 'comunicacao' ? 'Regra de comunicação (RF07)' : l?.fonte ?? ''}</small></dd></div>
        )}
        {r.criticoPorTempo ? <div className="wide"><dt>Por que Crítico</dt><dd>Sem atendimento além do prazo<small className="fonte">O valor está na faixa de atenção.</small></dd></div> : null}
      </dl>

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
          {a.nota?.os ? <p style={{ margin: 0 }}><b>OS JLL:</b> {a.nota.os}</p> : null}
          {a.nota?.descricao ? <p style={{ margin: 0 }}>{a.nota.descricao}</p> : null}
          {a.resolvidoEm ? <small className="cap">Resolvido {quando(a.resolvidoEm)}</small> : null}
        </section>
      ) : null}

      <section className="card m-hist" aria-label="Histórico">
        <h3>Histórico</h3>
        <ul className="tl">
          {f.historico.map((h, i) => <li key={i}>{h.texto}<small>{quando(h.em) + ' · ' + h.por + (h.detalhe ? ' · ' + h.detalhe : '')}</small></li>)}
        </ul>
      </section>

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
        <section className="card m-hist" aria-label="Ocorrências anteriores">
          <h3>Ocorrências anteriores</h3>
          <ul className="plist">
            {f.anteriores.map((o) => (
              <li key={o.id}><span className={'av lv-' + o.nivel}><Icone n={LVL[o.nivel].i} /></span><div className="t"><b>{o.titulo}</b><small>{SIT[o.situacao] + ' · ' + quando(o.criadoEm) + (o.nota?.os ? ' · OS ' + o.nota.os : '')}</small></div></li>
            ))}
          </ul>
        </section>
      ) : null}

      {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
      <div className="m-cta">
        {a.situacao === 'PENDENTE' ? (
          <button className="btn btn--cta" onClick={iniciar} disabled={salvando}><Icone n="wrench" cls="sm" />{salvando ? 'Salvando…' : 'Iniciar atendimento'}</button>
        ) : a.situacao === 'CONFIRMADO' ? (
          registrando
            ? <button className="btn btn--cta" type="submit" form="form-correcao" disabled={salvando}><Icone n="check" cls="sm" />{salvando ? 'Salvando…' : 'Concluir atendimento'}</button>
            : <button className="btn btn--cta" onClick={() => setRegistrando(true)}><Icone n="check" cls="sm" />Registrar correção</button>
        ) : (
          <button className="btn btn--cta" disabled><Icone n="check" cls="sm" />Alerta resolvido</button>
        )}
      </div>
    </div>
  );
}

/* ===== Conta ===== */
function Conta({ d, usuario }: { d: Campo | null; usuario: Usuario }) {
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
