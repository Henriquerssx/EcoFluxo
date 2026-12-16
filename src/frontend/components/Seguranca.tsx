'use client';
// Gestão de Segurança da Conta — Verificação em 2 Etapas (2FA / MFA via TOTP + códigos de recuperação).
// Acessível aos 3 perfis autenticados (gestor, consultor e técnico) em /seguranca.
import { useEffect, useState, type FormEvent } from 'react';
import { inicioDo } from '@/lib/acesso';
import {
  ativar2FA,
  carregarSessao,
  desativar2FA,
  iniciar2FA,
  obterStatus2FA,
  type Config2FA,
  type Status2FA,
  type Usuario,
} from '@/lib/sessao';
import { Aviso, CampoSenha, LayoutAcesso } from './acesso/Layout';
import { useIdioma } from './IdiomaProvider';

export default function Seguranca() {
  const { t } = useIdioma();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [status, setStatus] = useState<Status2FA | null>(null);
  const [config, setConfig] = useState<Config2FA | null>(null);
  const [codigosBackup, setCodigosBackup] = useState<string[] | null>(null);
  const [codigoConfirmacao, setCodigoConfirmacao] = useState('');
  const [modoDesativar, setModoDesativar] = useState<'codigo' | 'senha'>('codigo');
  const [codigoDesativar, setCodigoDesativar] = useState('');
  const [senhaDesativar, setSenhaDesativar] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  const recarregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      const u = await carregarSessao();
      if (!u) return;
      setUsuario(u);
      const s = await obterStatus2FA();
      setStatus(s);
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    void recarregar();
  }, []);

  const comecarAtivacao = async () => {
    setErro('');
    setOk('');
    setCodigosBackup(null);
    setOcupado(true);
    try {
      const dados = await iniciar2FA();
      setConfig(dados);
      setCodigoConfirmacao('');
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const confirmarAtivacao = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setOk('');
    setOcupado(true);
    try {
      const r = await ativar2FA(codigoConfirmacao);
      setConfig(null);
      setCodigoConfirmacao('');
      setCodigosBackup(r.codigosRecuperacao);
      setStatus({ ativo: true, codigosRestantes: r.codigosRecuperacao.length, atualizadoEm: new Date().toISOString() });
      setOk('Verificação em 2 etapas ativada.');
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const confirmarDesativacao = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setOk('');
    setOcupado(true);
    try {
      await desativar2FA(modoDesativar === 'codigo' ? { codigo: codigoDesativar } : { senha: senhaDesativar });
      setCodigoDesativar('');
      setSenhaDesativar('');
      setCodigosBackup(null);
      setStatus({ ativo: false, codigosRestantes: 0, atualizadoEm: null });
      setOk('Verificação em 2 etapas desativada nesta conta.');
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const copiarCodigos = async () => {
    if (!codigosBackup) return;
    try {
      await navigator.clipboard.writeText(codigosBackup.join('\n'));
      setOk('Códigos de recuperação copiados para a área de transferência.');
    } catch {
      setErro('Não foi possível copiar automaticamente. Anote ou selecione os códigos manualmente.');
    }
  };

  return (
    <LayoutAcesso>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 28 }}>{t('Segurança da conta (2FA)')}</h1>
          {usuario ? (
            <button type="button" className="btn" onClick={() => location.assign(inicioDo(usuario.perfil))}>
              {t('Voltar ao painel')}
            </button>
          ) : null}
        </div>

        <p className="lead" style={{ margin: 0 }}>
          {t('Ao entrar, além da senha, a plataforma pede um código do seu aplicativo autenticador (Google Authenticator, Authy ou Microsoft Authenticator).')}
        </p>

        {usuario ? (
          <p style={{ margin: 0, fontSize: 13, opacity: 0.8 }}>
            {t('Conta')}: <b>{usuario.nome}</b> ({usuario.email}) · {t(usuario.nomePerfil)}
          </p>
        ) : null}

        {erro ? <Aviso tipo="erro">{t(erro)}</Aviso> : null}
        {ok ? <Aviso tipo="ok">{t(ok)}</Aviso> : null}

        {carregando ? (
          <p role="status" style={{ color: 'var(--muted)' }}>{t('Carregando…')}</p>
        ) : null}

        {!carregando && codigosBackup ? (
          <section style={{ padding: 14, borderRadius: 12, border: '1px solid currentColor', opacity: 0.95 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>{t('Códigos de recuperação')}</h2>
            <p style={{ margin: '0 0 10px', fontSize: 13 }}>
              {t('Use um destes códigos se perder o celular. Cada um vale uma vez. Guarde-os agora: eles não aparecem de novo.')}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, fontFamily: 'monospace', fontSize: 14, marginBottom: 12 }}>
              {codigosBackup.map((c) => (
                <code key={c} style={{ padding: '6px 8px', borderRadius: 6, background: 'rgba(128,128,128,0.12)', textAlign: 'center' }}>{c}</code>
              ))}
            </div>
            <button type="button" className="btn btn--cta" onClick={() => void copiarCodigos()}>{t('Copiar os 8 códigos')}</button>
          </section>
        ) : null}

        {!carregando && status && !status.ativo && !config ? (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Aviso tipo="info">{t('A verificação em 2 etapas está desativada.')}</Aviso>
            <button type="button" className="btn btn--cta" disabled={ocupado} onClick={() => void comecarAtivacao()}>
              {t(ocupado ? 'Preparando QR Code…' : 'Ativar verificação em 2 etapas')}
            </button>
          </section>
        ) : null}

        {!carregando && config ? (
          <form onSubmit={confirmarAtivacao} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ margin: 0, fontSize: 14 }}>
              <b>1.</b> {t('No aplicativo autenticador, leia o QR Code ou digite a chave abaixo.')}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              {/* QR Code gerado pelo backend como data URL (SVG): next/image não otimiza data URL. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={config.qrSvgDataUrl}
                alt={t('QR Code para o aplicativo autenticador')}
                width={196}
                height={196}
                style={{ borderRadius: 8, background: '#ffffff', padding: 6 }}
              />
              <code style={{ fontSize: 12, letterSpacing: 1, wordBreak: 'break-all', textAlign: 'center' }}>
                {config.segredoManual}
              </code>
            </div>
            <div className="fld">
              <label htmlFor="codigo-ativar"><span><b>2.</b> {t('Digite o código de 6 dígitos do aplicativo')}</span></label>
              <input
                id="codigo-ativar"
                className="inp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                maxLength={10}
                value={codigoConfirmacao}
                onChange={(e) => setCodigoConfirmacao(e.target.value)}
                disabled={ocupado}
                required
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn--cta" disabled={ocupado}>
                {t(ocupado ? 'Validando…' : 'Confirmar e ativar 2FA')}
              </button>
              <button type="button" className="btn" disabled={ocupado} onClick={() => setConfig(null)}>
                {t('Cancelar')}
              </button>
            </div>
          </form>
        ) : null}

        {!carregando && status?.ativo ? (
          <form onSubmit={confirmarDesativacao} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Aviso tipo="ok">
              {t('Verificação em 2 etapas ativa · ' + status.codigosRestantes + (status.codigosRestantes === 1 ? ' código de recuperação restante' : ' códigos de recuperação restantes'))}
            </Aviso>
            <div role="group" aria-label={t('Como confirmar')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={'btn' + (modoDesativar === 'codigo' ? ' btn--cta' : '')}
                aria-pressed={modoDesativar === 'codigo'}
                onClick={() => setModoDesativar('codigo')}
              >
                {t('Confirmar com código 2FA')}
              </button>
              <button
                type="button"
                className={'btn' + (modoDesativar === 'senha' ? ' btn--cta' : '')}
                aria-pressed={modoDesativar === 'senha'}
                onClick={() => setModoDesativar('senha')}
              >
                {t('Confirmar com senha atual')}
              </button>
            </div>
            {modoDesativar === 'codigo' ? (
              <div className="fld">
                <label htmlFor="codigo-desativar"><span>{t('Código atual de 6 dígitos')}</span></label>
                <input
                  id="codigo-desativar"
                  className="inp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={10}
                  value={codigoDesativar}
                  onChange={(e) => setCodigoDesativar(e.target.value)}
                  disabled={ocupado}
                  required
                />
              </div>
            ) : (
              <CampoSenha
                rotulo="Senha atual"
                id="senha-desativar"
                placeholder="••••••••••••"
                autoComplete="current-password"
                value={senhaDesativar}
                onChange={(e) => setSenhaDesativar(e.target.value)}
                disabled={ocupado}
                required
              />
            )}
            <button type="submit" className="btn" disabled={ocupado}>
              {t(ocupado ? 'Desativando…' : 'Desativar verificação em 2 etapas')}
            </button>
          </form>
        ) : null}
      </div>
    </LayoutAcesso>
  );
}