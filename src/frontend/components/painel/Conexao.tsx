'use client';
// Estado da conexão no painel: tela "Sem conexão" antes da sessão carregar, status no cabeçalho e
// faixa de sincronização do PWA.
import { useEffect } from 'react';
import { carregarSessao } from '@/lib/sessao';
import { limparErroPwa, sincronizarAgora, type EstadoPwa } from '@/lib/pwa';
import { Icone, Pulso } from '../ui';
import { useIdioma } from '../IdiomaProvider';

/**
 * Sessão que não carregou sem conexão (por exemplo, logo depois de entrar, antes de a sessão ficar
 * salva no aparelho): em vez da tela em branco, avisa e tenta de novo sozinha a cada 3 s e ao voltar a
 * rede; com a sessão de volta, a plataforma abre sem recarregar.
 */
export function SemConexaoInicial() {
  const { t } = useIdioma();
  useEffect(() => {
    const tentar = () => { void carregarSessao(); };
    const id = window.setInterval(tentar, 3000);
    window.addEventListener('online', tentar);
    return () => { window.clearInterval(id); window.removeEventListener('online', tentar); };
  }, []);
  return (
    <div id="app" className="app sem-conexao-inicial">
      <main className="sci" role="status">
        <Pulso />
        <h1>{t('Sem conexão')}</h1>
        <p>{t('Não foi possível abrir a plataforma agora. Assim que a conexão voltar, ela abre sozinha.')}</p>
        <button className="btn btn--accent" onClick={() => void carregarSessao()}><Icone n="refresh" cls="sm" />{t('Tentar agora')}</button>
      </main>
    </div>
  );
}

/** Status da conexão sempre visível no cabeçalho (como o "Online/Offline" do PecSync). */
export function StatusRede({ pwa }: { pwa: EstadoPwa }) {
  const { t } = useIdioma();
  const txt = !pwa.online ? 'Offline' : pwa.sincronizando ? 'Sincronizando' : 'Online';
  return (
    <span className={'rede rede--' + (!pwa.online ? 'off' : pwa.sincronizando ? 'sync' : 'on')} role="status" aria-label={t('Status da conexão: ' + txt)}>
      <i aria-hidden="true" /><span className="rede-txt">{t(txt)}</span>
    </span>
  );
}

/**
 * Faixa de sincronização (PWA), com os estados do PecSync: aparece só quando pede atenção.
 * - Offline: dados salvos com a hora e as ações que aguardam conexão;
 * - Sincronizando: enviando as ações salvas;
 * - Envios pendentes: online com ações na fila, com "Sincronizar agora" (e o erro, se houver);
 * - Erro de envio: uma ação recusada pela plataforma;
 * - Conectado / Sincronizado: confirmação rápida ao reconectar ou depois de enviar a fila.
 */
export function AvisoConexao({ pwa, atualizadoEm }: { pwa: EstadoPwa; atualizadoEm: string | null }) {
  const { t } = useIdioma();
  const hora = atualizadoEm ? new Date(atualizadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;
  const n = pwa.pendentes;
  const acoes = n + (n === 1 ? ' ação salva' : ' ações salvas') + ' no aparelho';
  if (!pwa.online) {
    return (
      <div className="conexao conexao--off" role="status">
        <Icone n="off" cls="sm" />
        <div className="conexao-tx">
          <b>{t('Sem conexão')}</b>
          <span>{t(hora ? 'Dados de ' + hora + '.' : 'Sem dados salvos neste aparelho.')}</span>
          {n ? <span>{t(n === 1 ? '1 ação aguarda conexão para sincronizar.' : n + ' ações aguardam conexão para sincronizar.')}</span> : null}
        </div>
      </div>
    );
  }
  if (pwa.sincronizando) {
    return (
      <div className="conexao conexao--sync" role="status">
        <Icone n="refresh" cls="sm" />
        <div className="conexao-tx"><b>{t('Sincronizando')}</b><span>{t('Enviando ' + acoes + '…')}</span></div>
      </div>
    );
  }
  if (n) {
    return (
      <div className={'conexao conexao--pend' + (pwa.erro ? ' conexao--erro' : '')} role="status">
        <Icone n={pwa.erro ? 'tri' : 'clock'} cls="sm" />
        <div className="conexao-tx">
          <b>{t('Envios pendentes')}</b>
          <span>{t(pwa.erro ?? (n === 1 ? '1 ação ainda precisa ser enviada.' : n + ' ações ainda precisam ser enviadas.'))}</span>
        </div>
        <button className="btn btn--sm btn--accent conexao-btn" onClick={() => void sincronizarAgora()}><Icone n="refresh" cls="sm" />{t('Sincronizar agora')}</button>
      </div>
    );
  }
  if (pwa.erro) {
    return (
      <div className="conexao conexao--erro" role="alert">
        <Icone n="tri" cls="sm" /><div className="conexao-tx"><b>{t('Envio recusado')}</b><span>{t(pwa.erro)}</span></div>
        <button className="conexao-x" aria-label={t('Fechar o aviso')} onClick={limparErroPwa}><Icone n="x" cls="xs" /></button>
      </div>
    );
  }
  if (pwa.confirmacao) {
    const c = pwa.confirmacao;
    return (
      <div className="conexao conexao--ok" role="status" key={c.n}>
        <Icone n="check" cls="sm" />
        <div className="conexao-tx">
          <b>{t(c.tipo === 'sincronizado' ? 'Sincronizado' : 'Conectado')}</b>
          <span>{t(c.tipo === 'sincronizado' ? (c.enviadas === 1 ? '1 ação enviada. Dados atualizados.' : c.enviadas + ' ações enviadas. Dados atualizados.') : 'Dados atualizados.')}</span>
        </div>
      </div>
    );
  }
  return null;
}
