'use client';
// Visão do Técnico(a) de manutenção (RF01): fila de campo com os alertas abertos e o estado de cada
// ativo, pensada para o celular. Os dados vêm de /api/campo e se atualizam pelos eventos ao vivo.
import { useState, type CSSProperties } from 'react';
import type { AlertaTela, AtivoCampo, Campo, Nivel } from '@/lib/tipos';
import { dur, haQuanto } from '@/lib/formato';
import { nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { Cabecalho, ChipNivel, Icone, LVL, SIT, iconeDoTipo } from './ui';

const ORDEM: Record<Nivel, number> = { critico: 0, atencao: 1, desconectado: 2, normal: 3 };
type Filtro = 'all' | Nivel;

function CartaoAlerta({ a, i }: { a: AlertaTela; i: number }) {
  return (
    <article className="acard" style={{ '--i': i } as CSSProperties}>
      <div className="row">
        <span className={'ic ' + a.nivel}><Icone n={LVL[a.nivel].i} /></span>
        <div style={{ flex: 1, minWidth: 0 }}><b>{a.titulo}</b><small>{a.ativo + (a.local ? ' · ' + a.local : '')}</small></div>
      </div>
      <div className="meta">
        <ChipNivel nivel={a.nivel} />
        <small>{SIT[a.situacao] + ' · há ' + dur(a.haMin) + (a.leitura ? ' · ' + valorLeitura(a.leitura) : '')}</small>
      </div>
    </article>
  );
}

function CartaoAtivo({ a, i }: { a: AtivoCampo; i: number }) {
  return (
    <article className="acard" style={{ '--i': i } as CSSProperties}>
      <div className="row">
        <span className={'ic ' + a.estado}><Icone n={iconeDoTipo(a.tipo)} /></span>
        <div style={{ flex: 1, minWidth: 0 }}><b>{a.nome}</b><small>{a.codigo + (a.local ? ' · ' + a.local : '')}</small></div>
      </div>
      <div className="meta">
        <ChipNivel nivel={a.estado} />
        <small>{a.principal ? nomeMedicao(a.principal.medicao) + ': ' + valorLeitura(a.principal) + ' · ' + haQuanto(a.principal.em) : 'Sem leitura · ' + haQuanto(a.ultimaComunicacao)}</small>
      </div>
    </article>
  );
}

export function TelaCampo({ d, edificio, perguntar }: { d: Campo | null; edificio: string; perguntar: (q: string) => void }) {
  const [filtro, setFiltro] = useState<Filtro>('all');
  const alertas = (d?.alertas ?? []).slice().sort((a, b) => ORDEM[a.nivel] - ORDEM[b.nivel] || a.haMin - b.haMin);
  const pendentes = alertas.filter((a) => a.situacao === 'PENDENTE');
  const ativos = (d?.ativos ?? []).slice().sort((a, b) => ORDEM[a.estado] - ORDEM[b.estado] || a.nome.localeCompare(b.nome));
  const fora = ativos.filter((a) => a.estado !== 'normal');
  const conta = (f: Filtro) => ativos.filter((a) => f === 'all' || a.estado === f).length;
  const lista = ativos.filter((a) => filtro === 'all' || a.estado === filtro);

  return (
    <>
      <Cabecalho
        titulo="Fila de campo" crumb={'Manutenção · ' + edificio}
        acoes={<button className="btn btn--outline" onClick={() => perguntar('Algum ativo precisa de atenção agora?')}><Icone n="sparkle" cls="sm" />Perguntar à Luna</button>}
      />
      <div className="grid g3">
        <section className="card card--dark kpi">
          <div className="top-row"><span className="tag tag--dark">Pendentes na sua fila</span></div>
          <div className="big num">{d ? pendentes.length : '—'}</div>
          <div className="kst ok"><Icone n={pendentes.length ? 'bell' : 'check'} />{pendentes.length ? 'alertas aguardando atendimento' : 'Nenhum alerta pendente'}</div>
        </section>
        <section className="card kpi">
          <div className="top-row"><span className="rb rb--line rb--sm" aria-hidden="true"><Icone n="tri" cls="sm" /></span><span className="lb">Ativos fora<br />do normal</span></div>
          <div className="big num">{d ? fora.length : '—'}<small>de {ativos.length}</small></div>
          <div className={'kst ' + (fora.length ? 'warn' : 'ok')}><Icone n={fora.length ? 'tri' : 'check'} />{fora.length ? 'veja a lista abaixo' : 'Todos operando normalmente'}</div>
        </section>
        <section className="card kpi">
          <div className="top-row"><span className="rb rb--line rb--sm" aria-hidden="true"><Icone n="off" cls="sm" /></span><span className="lb">Sem<br />comunicação</span></div>
          <div className="big num">{d ? conta('desconectado') : '—'}</div>
          <div className="kst ok"><Icone n="clock" />{'ativos sem enviar leituras'}</div>
        </section>
      </div>

      <div className="grid g2 campo">
        <section className="card" aria-label="Alertas da fila">
          <div className="chead"><div><h3>Alertas</h3><div className="cap">Abertos, do mais grave ao mais leve</div></div></div>
          <div className="clist">
            {alertas.length ? alertas.map((a, i) => <CartaoAlerta key={a.id} a={a} i={i} />) : (
              <div className="empty">Nenhum alerta aberto na sua fila. Acompanhe ao lado o estado de cada ativo.</div>
            )}
          </div>
        </section>
        <section className="card" aria-label="Estado dos ativos">
          <div className="chead"><div><h3>Estado dos ativos</h3><div className="cap">Última leitura de cada ativo da bancada</div></div></div>
          <div className="mfilt" role="group" aria-label="Filtrar por estado" style={{ marginBottom: 12 }}>
            {([['all', 'Todos'], ['critico', 'Crítico'], ['atencao', 'Atenção'], ['desconectado', 'Desconectado'], ['normal', 'Normal']] as [Filtro, string][]).map(([k, t]) => (
              <button key={k} className="stchip" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t}<span className="n">{conta(k)}</span></button>
            ))}
          </div>
          <div className="clist" aria-live="polite">
            {lista.length ? lista.map((a, i) => <CartaoAtivo key={a.id} a={a} i={i} />) : <div className="empty">{d ? 'Nenhum ativo neste estado.' : 'Carregando os ativos…'}</div>}
          </div>
        </section>
      </div>
    </>
  );
}
