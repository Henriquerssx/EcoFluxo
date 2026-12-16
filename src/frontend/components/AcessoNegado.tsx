'use client';
// Rota de outro perfil (RF01): a pessoa continua logada, mas não vê a tela. A API também responde 403.
import { useEffect } from 'react';
import { carregarSessao, sair, useUsuario } from '@/lib/sessao';
import { inicioDo } from '@/lib/acesso';
import { Icone, Pulso } from './ui';
import { LunaAvatar } from './luna/Avatar';
import { useIdioma } from './IdiomaProvider';

export function AcessoNegado() {
  const u = useUsuario();
  const { t } = useIdioma();
  useEffect(() => { if (!u) void carregarSessao(); }, [u]);
  return (
    <div id="app" className="app">
      <main className="negado" aria-labelledby="negado-t">
        <div className="logo"><Pulso />EcoFluxo</div>
        <div className="negado-c">
          <LunaAvatar tam="lg" estado="thinking" />
          <div className="ebw">{t('Erro 403 · acesso negado')}</div>
          <h1 id="negado-t">{t('Esta área não pertence ao seu perfil')}</h1>
          <p className="lead">
            {u ? <>{t('Você entrou como ')}<b>{u.nome}</b> ({t(u.nomePerfil)}). </> : null}
            {t('Se precisar destes dados, fale com a gestão de facilities.')}
          </p>
          <div className="negado-a">
            {/* Até a sessão carregar, o destino não é conhecido: o botão fica desabilitado. */}
            {u ? (
              <a className="btn btn--cta" href={inicioDo(u.perfil)}><Icone n="arrowL" cls="sm" />{t('Ir para a minha tela')}</a>
            ) : (
              <button type="button" className="btn btn--cta" disabled aria-busy="true"><Icone n="arrowL" cls="sm" />{t('Ir para a minha tela')}</button>
            )}
            <button type="button" className="btn btn--outline" onClick={() => void sair()}><Icone n="logout" cls="sm" />{t('Sair')}</button>
          </div>
        </div>
      </main>
    </div>
  );
}
