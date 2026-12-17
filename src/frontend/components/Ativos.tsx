'use client';
// Tela de Ativos: cada ativo da bancada com o estado e as leituras consolidadas dos sensores dele
// (vazão -> caixa d'água, SCT-013 -> caixa de energia, temperatura -> ar-condicionado, VL53L0X ->
// presença de pessoas). O detalhe do ar-condicionado mostra à parte a presença e a energia relacionadas.
import { useRef, useState, type CSSProperties } from 'react';
import type { AtivoTela, Ativos as Dados, GrupoAtivo } from '@/lib/tipos';
import { haQuanto } from '@/lib/formato';
import { agruparEixos, nomeMedicao, valorLeitura } from '@/lib/medicoes';
import { AreaRolavel, Cabecalho, ChipNivel, Icone, LEITURA, Paginador, Rb, Segmentado, iconeDaMedicao, useDialogo, type NomeIcone } from './ui';
import { FormAviso } from './Avisos';
import { LuzAlerta } from './LuzAlerta';
import { useIdioma } from './IdiomaProvider';

const POR_PAGINA = 7;
const ICONE_GRUPO: Record<GrupoAtivo, NomeIcone> = { agua: 'drop', energia: 'bolt', climatizacao: 'cpu', presenca: 'signal' };
const NOME_GRUPO: Record<GrupoAtivo, string> = { agua: 'Água', energia: 'Energia', climatizacao: 'Climatização', presenca: 'Presença' };

type Filtro = GrupoAtivo | 'all';

/** Detalhe do ativo: estado, local, dispositivo e a última leitura de cada sensor consolidado nele. */
function DetalheAtivo({ a, aoFechar, avisar }: { a: AtivoTela; aoFechar: () => void; avisar: () => void }) {
  const { t } = useIdioma();
  const ref = useRef<HTMLElement>(null);
  // Foco no Fechar ao abrir, Tab preso no painel, Esc fecha e o foco volta ao ativo da tabela.
  useDialogo(ref, aoFechar, '.rb');
  return (
    <>
      <div className="scrim" role="presentation" onClick={aoFechar} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="ativo-det-t" ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div><div className="eyebrow">{t('Ativo · ' + a.codigo)}</div><h3 id="ativo-det-t">{a.nome}</h3></div>
          <Rb icone="x" label="Fechar" cls="rb--line" onClick={aoFechar} />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <ChipNivel nivel={a.estado} />
          {a.grupo ? <span className="chip chip--plain"><Icone n={ICONE_GRUPO[a.grupo]} cls="sm" />{t(NOME_GRUPO[a.grupo])}</span> : null}
          {a.tier1 ? <span className="chip chip--plain">{t('Tier 1')}</span> : null}
        </div>
        <dl className="tiles" style={{ margin: 0 }}>
          <div className="wide"><dt>{t('Local')}</dt><dd>{[a.site, a.local, a.andar].filter(Boolean).join(' · ') || t('—')}</dd></div>
          <div><dt>{t('Comunicação')}</dt><dd>{t(haQuanto(a.ultimaComunicacao))}<small className="fonte">{a.dispositivo ?? t('sem dispositivo')}</small></dd></div>
          <div><dt>{t('Alertas abertos')}</dt><dd className="num">{a.alertasAbertos}</dd></div>
        </dl>
        <div>
          <h4 style={{ margin: '0 0 12px', fontWeight: 500 }}>{t('Leituras dos sensores')}</h4>
          {a.medicoes.length ? (
            <ul className="plist">
              {agruparEixos(a.medicoes).map((m) => (
                <li key={m.medicao}>
                  <span className={'av' + (m.status === 'STATUS_SENSOR_FAULT' ? ' lv-atencao' : '')}><Icone n={iconeDaMedicao(m.medicao)} /></span>
                  <div className="t">
                    <b>{t(nomeMedicao(m.medicao) + ': ' + valorLeitura(m))}</b>
                    <small>{t((m.eixos ? 'eixos ' + m.eixos + ' · ' : '') + m.sensor + ' · ' + haQuanto(m.em) + (m.status === 'STATUS_SENSOR_FAULT' ? ' · ' + LEITURA[m.status].t : ''))}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty" style={{ padding: '18px 8px' }}>{t('Nenhuma leitura deste ativo ainda.')}</div>
          )}
        </div>
        {a.relacionadas.length ? (
          <div>
            <h4 style={{ margin: '0 0 12px', fontWeight: 500 }}>{t('Do mesmo ambiente ')}<span className="cap" style={{ fontWeight: 400 }}>{t('· lidos em outros ativos')}</span></h4>
            <ul className="plist">
              {a.relacionadas.map((m) => (
                <li key={m.medicao}>
                  <span className="av"><Icone n={iconeDaMedicao(m.medicao)} /></span>
                  <div className="t">
                    <b>{t(nomeMedicao(m.medicao) + ': ' + valorLeitura(m))}</b>
                    <small>{t(m.ativo + ' · ' + m.sensor + ' · ' + haQuanto(m.em))}</small>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div style={{ marginTop: 'auto', display: 'flex', gap: 10 }}>
          <button className="btn btn--cta" style={{ flex: 1 }} onClick={avisar}><Icone n="megafone" cls="sm" />{t('Avisar técnicos')}</button>
          <button className="btn btn--soft" onClick={aoFechar}>{t('Fechar')}</button>
        </div>
      </aside>
    </>
  );
}

export function TelaAtivos({ d, aviso, aoMudar, versao = 0 }: { d: Dados | null; aviso: (m: string) => void; aoMudar: () => void; versao?: number }) {
  const { t } = useIdioma();
  const [grupo, setGrupo] = useState<Filtro>('all');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [aberto, setAberto] = useState<string | null>(null);
  // Formulário de aviso para os técnicos: null fechado; '' sem ativo escolhido; id do ativo.
  const [avisoDe, setAvisoDe] = useState<string | null>(null);

  const todos = d?.ativos ?? [];
  const q = busca.trim().toLowerCase();
  const base = todos.filter((a) => (grupo === 'all' || a.grupo === grupo) && (!q || (a.nome + ' ' + a.codigo + ' ' + a.tipo).toLowerCase().includes(q)));
  const linhas = base;
  const paginas = Math.max(1, Math.ceil(linhas.length / POR_PAGINA)), pg = Math.min(pagina, paginas);
  const pagLinhas = linhas.slice((pg - 1) * POR_PAGINA, pg * POR_PAGINA);
  const sujo = !!q || grupo !== 'all';
  const ativo = aberto ? todos.find((a) => a.id === aberto) ?? null : null;
  const limpar = () => { setGrupo('all'); setBusca(''); setPagina(1); };

  return (
    <>
      <Cabecalho
        titulo="Ativos" crumb="Ativos"
        eyebrow={'Equipamentos da bancada · ' + todos.length + ' monitorado' + (todos.length === 1 ? '' : 's')}
        acoes={
          <>
            <Segmentado
              chave="ativos-grupo" valor={grupo} label="Tipo de ativo"
              opcoes={[['all', 'Todos'], ['agua', 'Água'], ['energia', 'Energia'], ['climatizacao', 'Climatização'], ['presenca', 'Presença']]}
              aoMudar={(v) => { setGrupo(v); setPagina(1); }}
            />
            {sujo ? <button className="btn btn--white" onClick={limpar}><Icone n="x" cls="sm" />{t('Limpar filtros')}</button> : null}
          </>
        }
      />
      <section className="card" id="assets-card" aria-label={t('Lista de ativos')}>
        <div className="filters">
          <label className="fld" htmlFor="a-q" style={{ flex: 1, minWidth: 220 }}>
            <span>{t('Buscar por nome ou código')}</span>
            <input className="inp" id="a-q" type="search" placeholder={t("Ex.: caixa d'água, HVAC-01, presença")} value={busca} autoComplete="off" onChange={(e) => { setBusca(e.target.value); setPagina(1); }} />
          </label>
        </div>
        <AreaRolavel rotulo="Lista de ativos">
          <table className="tbl" aria-label={t('Lista de ativos')}>
            <thead><tr><th scope="col">{t('Equipamento')}</th><th scope="col">{t('Local')}</th><th scope="col" className="r">{t('Última leitura')}</th><th scope="col">{t('Estado')}</th><th scope="col">{t('Atualizado')}</th></tr></thead>
            <tbody>
              {pagLinhas.length ? pagLinhas.map((a, i) => (
                // A linha inteira abre o detalhe com o mouse; no teclado e no leitor de tela, o botão do nome.
                <tr key={a.id} className="click" style={{ '--r': i } as CSSProperties} onClick={() => setAberto(a.id)}>
                  <td>
                    <div className="who">
                      <span className="av" aria-hidden="true"><Icone n={a.grupo ? ICONE_GRUPO[a.grupo] : 'gauge'} /></span>
                      <div><button type="button" className="btn-texto" aria-haspopup="dialog" onClick={(e) => { e.stopPropagation(); setAberto(a.id); }}><b>{a.nome}</b></button><small>{t(a.codigo + ' · ' + (a.grupo ? NOME_GRUPO[a.grupo] : a.tipo) + (a.tier1 ? ' · Tier 1' : '') + ' · ' + a.medicoes.length + ' medições')}</small></div>
                    </div>
                  </td>
                  <td>{[a.site, a.local].filter(Boolean).join(' · ')}</td>
                  <td className="r num">{t(a.principal ? nomeMedicao(a.principal.medicao) + ' ' + valorLeitura(a.principal) : 'Sem dado')}</td>
                  <td><ChipNivel nivel={a.estado} /></td>
                  <td className="cap">{t(haQuanto(a.ultimaComunicacao))}</td>
                </tr>
              )) : (
                <tr><td colSpan={5}><div className="empty" role="status">{t(!d ? 'Carregando os ativos…' : todos.length ? 'Nenhum ativo com esses filtros.' : 'Nenhum ativo cadastrado.')}{d && todos.length ? <> <button type="button" className="btn btn--white" onClick={limpar}>{t('Limpar filtros')}</button></> : null}</div></td></tr>
              )}
            </tbody>
          </table>
        </AreaRolavel>
        <Paginador pagina={pg} paginas={paginas} exibidos={pagLinhas.length} total={linhas.length} mudar={setPagina} />
      </section>
      <LuzAlerta versao={versao} aviso={aviso} />
      {ativo && avisoDe === null ? <DetalheAtivo a={ativo} aoFechar={() => setAberto(null)} avisar={() => setAvisoDe(ativo.id)} /> : null}
      {avisoDe !== null ? (
        <FormAviso ativos={todos} ativoInicial={avisoDe || undefined} aoFechar={() => setAvisoDe(null)} aoEnviar={(m) => { aviso(m); setAberto(null); aoMudar(); }} />
      ) : null}
    </>
  );
}
