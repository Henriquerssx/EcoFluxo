'use client';
// Login da plataforma (RF01 / RNF06), com react-hook-form + zod (mesmas regras do backend).
// O e-mail e a senha vão para o backend, que confere no Supabase Auth e devolve a sessão em um cookie
// HttpOnly (JWT assinado). Também oferece entrada federada com Google (OAuth 2.0 via redirect no
// backend, política fail-closed). Cada perfil cai direto na própria visão.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { confirmarVinculoGoogle, entrar, verificar2FA } from '@/lib/sessao';
import { inicioDo, podeAcessar, type Perfil } from '@/lib/acesso';
import { esquemaLogin, type DadosLogin } from '@/lib/validacao';
import { Palavras } from './ui';
import { Aviso, CampoSenha, ErroCampo, LayoutAcesso } from './acesso/Layout';
import { useIdioma } from './IdiomaProvider';

const ERROS_OAUTH: Record<string, string> = {
  'nao-autorizado': 'Esta conta Google não está cadastrada na plataforma. Fale com o administrador.',
  'email-nao-verificado': 'Verifique o e-mail da sua conta Google e tente de novo.',
  'conta-conflito': 'Esta conta já está vinculada a outra identidade Google. Fale com o administrador.',
  'oauth-cancelado': 'Login com Google cancelado.',
  'oauth-invalido': 'O acesso com Google expirou. Tente de novo.',
  'google-indisponivel': 'Entrar com Google não está disponível aqui. Use e-mail e senha.',
  'oauth-falhou': 'Não foi possível concluir o login com Google. Tente novamente.',
  'mfa-indisponivel': 'Não foi possível conferir o código agora. Tente de novo em instantes.',
};

/** Volta para a página pedida antes do login, se ela for do perfil; senão, a tela inicial do perfil. */
function destino(perfil: Perfil) {
  const volta = new URLSearchParams(location.search).get('volta') ?? '';
  const ok = volta.startsWith('/') && !volta.startsWith('//') && !volta.includes('\\') && podeAcessar(perfil, volta.split(/[?#]/)[0]);
  return ok ? volta : inicioDo(perfil);
}

/** Caminho de retorno seguro para enviar ao fluxo OAuth do Google (sem open redirect). */
function voltaSegura() {
  const volta = new URLSearchParams(location.search).get('volta') ?? '';
  return volta.startsWith('/') && !volta.startsWith('//') && !volta.includes('\\') ? volta : '';
}

export default function Login() {
  const { t } = useIdioma();
  const [erroServidor, setErroServidor] = useState('');
  const [aviso, setAviso] = useState('');
  // Etapa 2FA: quando a conta tem verificação em 2 etapas ativa, exibe o campo de código antes de conceder acesso.
  const [etapa2FA, setEtapa2FA] = useState(false);
  const [email2FA, setEmail2FA] = useState('');
  const [codigo2FA, setCodigo2FA] = useState('');
  const [usandoBackup, setUsandoBackup] = useState(false);
  const [verificando2FA, setVerificando2FA] = useState(false);
  // Etapa de confirmação de 1º vínculo Google para endereços fora do Gmail e sem claim `hd` do Google Workspace.
  const [etapaVinculoGoogle, setEtapaVinculoGoogle] = useState(false);
  const [senhaVinculo, setSenhaVinculo] = useState('');
  const [confirmandoVinculo, setConfirmandoVinculo] = useState(false);
  // Login aceito: o formulário fica travado enquanto a página do perfil carrega. Estado explícito, porque
  // o isSubmitSuccessful do react-hook-form também vira true quando o erro é tratado no catch.
  const [redirecionando, setRedirecionando] = useState(false);
  const [redirecionandoGoogle, setRedirecionandoGoogle] = useState(false);
  // Depois de um erro, o foco volta ao campo (ele fica desabilitado durante o envio e perde o foco).
  const codigoRef = useRef<HTMLInputElement>(null), senhaVinculoRef = useRef<HTMLInputElement>(null);
  const { register, handleSubmit, setFocus, resetField, formState: { errors, isSubmitting } } = useForm<DadosLogin>({
    resolver: zodResolver(esquemaLogin),
    defaultValues: { email: '', senha: '' },
    reValidateMode: 'onChange',
  });

  useEffect(() => {
    // Chrome/Safari bfcache: se o usuário apertar "Voltar" na tela do Google, destrava o formulário.
    const aoRestaurar = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setRedirecionando(false);
        setRedirecionandoGoogle(false);
      }
    };
    window.addEventListener('pageshow', aoRestaurar);
    return () => window.removeEventListener('pageshow', aoRestaurar);
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get('etapa') === 'vincular-google') {
      setEtapaVinculoGoogle(true);
      return;
    }
    if (q.get('etapa') === '2fa') {
      setEtapa2FA(true);
      return;
    }
    const erroOAuth = q.get('erro');
    if (erroOAuth && ERROS_OAUTH[erroOAuth]) {
      setErroServidor(ERROS_OAUTH[erroOAuth]);
      // Remove ?erro= da URL preservando ?volta= para não reapresentar o erro ao recarregar.
      q.delete('erro');
      const novaQuery = q.toString();
      history.replaceState(null, '', location.pathname + (novaQuery ? '?' + novaQuery : ''));
    } else if (q.has('sair')) setAviso('Sua sessão terminou. Entre de novo para continuar.');
    else if (q.has('senha-alterada')) setAviso('Senha alterada. Entre com a nova senha.');
    setFocus('email');
  }, [setFocus]);

  const enviar = async ({ email, senha }: DadosLogin) => {
    setErroServidor(''); setAviso('');
    try {
      const r = await entrar(email, senha);
      if (r.requer2FA) {
        setEtapa2FA(true);
        setEmail2FA(r.email);
        setCodigo2FA('');
        setUsandoBackup(false);
        return;
      }
      setRedirecionando(true);
      location.replace(destino(r.usuario.perfil));
    } catch (err) {
      setErroServidor((err as Error).message);
      resetField('senha');
      setFocus('senha');
    }
  };

  const entrarComGoogle = () => {
    if (ocupado) return;
    setErroServidor('');
    setAviso('');
    setRedirecionando(true);
    setRedirecionandoGoogle(true);
    const v = voltaSegura();
    location.assign('/api/auth/google' + (v ? '?volta=' + encodeURIComponent(v) : ''));
  };

  const enviarCodigo2FA = async (e: FormEvent) => {
    e.preventDefault();
    setErroServidor('');
    setAviso('');
    setVerificando2FA(true);
    try {
      const u = await verificar2FA(codigo2FA);
      setRedirecionando(true);
      location.replace(destino(u.perfil));
    } catch (err) {
      setErroServidor((err as Error).message);
      setCodigo2FA('');
    } finally {
      setVerificando2FA(false);
      setTimeout(() => codigoRef.current?.focus(), 0);
    }
  };

  const enviarConfirmacaoVinculo = async (e: FormEvent) => {
    e.preventDefault();
    setErroServidor('');
    setAviso('');
    setConfirmandoVinculo(true);
    try {
      const r = await confirmarVinculoGoogle(senhaVinculo);
      setSenhaVinculo('');
      if (r.requer2FA) {
        setEtapaVinculoGoogle(false);
        setEtapa2FA(true);
        setEmail2FA(r.email);
        setCodigo2FA('');
        setUsandoBackup(false);
        setAviso('Conta Google vinculada.');
        return;
      }
      setRedirecionando(true);
      location.replace(destino(r.usuario.perfil));
    } catch (err) {
      setErroServidor((err as Error).message);
      setSenhaVinculo('');
    } finally {
      setConfirmandoVinculo(false);
      setTimeout(() => senhaVinculoRef.current?.focus(), 0);
    }
  };

  const voltarAoLogin = () => {
    setEtapa2FA(false);
    setEtapaVinculoGoogle(false);
    setSenhaVinculo('');
    setEmail2FA('');
    setCodigo2FA('');
    setUsandoBackup(false);
    setErroServidor('');
    setAviso('');
    resetField('senha');
    const q = new URLSearchParams(location.search);
    if (q.has('etapa')) {
      q.delete('etapa');
      const novaQuery = q.toString();
      history.replaceState(null, '', location.pathname + (novaQuery ? '?' + novaQuery : ''));
    }
  };

  const ocupado = isSubmitting || verificando2FA || confirmandoVinculo || redirecionando;

  // Etapas de um campo só (código 2FA, senha do vínculo): o foco vai para o campo ao abrir a etapa.
  useEffect(() => {
    if (etapa2FA) codigoRef.current?.focus();
    else if (etapaVinculoGoogle) senhaVinculoRef.current?.focus();
  }, [etapa2FA, etapaVinculoGoogle, usandoBackup]);

  if (etapaVinculoGoogle) {
    return (
      <LayoutAcesso>
        <form id="login-vincular-google" noValidate onSubmit={enviarConfirmacaoVinculo} aria-busy={ocupado}>
          <div className="anim"><h1><Palavras texto="Confirmar vínculo Google" /></h1></div>
          <p className="lead">
            {t('Primeiro acesso com esta conta Google: confirme a senha da sua conta EcoFluxo. Depois, você entra direto pelo Google.')}
          </p>

          <CampoSenha
            rotulo="Senha atual da EcoFluxo"
            id="senha-vinculo-google"
            ref={senhaVinculoRef}
            erro={erroServidor || undefined}
            erroNoAviso
            placeholder="••••••••••••"
            autoComplete="current-password"
            value={senhaVinculo}
            onChange={(e) => setSenhaVinculo(e.target.value)}
            disabled={ocupado}
            required
          />

          {erroServidor ? <Aviso tipo="erro" id="senha-vinculo-google-erro">{t(erroServidor)}</Aviso> : aviso ? <Aviso tipo="info">{t(aviso)}</Aviso> : null}

          <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" disabled={ocupado} onClick={voltarAoLogin}>{t('Voltar')}</button>
            <button className="btn btn--cta" type="submit" disabled={ocupado || !senhaVinculo}>
              {ocupado ? <><span className="giro" aria-hidden="true" />{t('Confirmando…')}</> : t('Confirmar vínculo')}
            </button>
          </div>
        </form>
      </LayoutAcesso>
    );
  }

  if (etapa2FA) {
    return (
      <LayoutAcesso>
        <form id="login-2fa" noValidate onSubmit={enviarCodigo2FA} aria-busy={ocupado}>
          <div className="anim"><h1><Palavras texto="Verificação em 2 etapas" /></h1></div>
          <p className="lead">
            {email2FA ? <>{t('Confirmando acesso para ')}<b>{email2FA}</b>{t('. ')}</> : null}
            {t(usandoBackup
              ? 'Digite um dos seus códigos de recuperação (XXXX-XXXX-XXXX). Cada um vale uma vez.'
              : 'Digite o código de 6 dígitos do seu aplicativo autenticador.')}
          </p>

          <div className="fld">
            <label htmlFor="codigo-2fa">
              <span>{t(usandoBackup ? 'Código de recuperação' : 'Código de 6 dígitos')}</span>
            </label>
            <input
              id="codigo-2fa"
              ref={codigoRef}
              className="inp"
              aria-invalid={!!erroServidor}
              aria-describedby={erroServidor ? 'codigo-2fa-erro' : undefined}
              type="text"
              inputMode={usandoBackup ? 'text' : 'numeric'}
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder={t(usandoBackup ? 'XXXX-XXXX-XXXX' : '000000')}
              maxLength={usandoBackup ? 24 : 10}
              value={codigo2FA}
              onChange={(e) => setCodigo2FA(e.target.value)}
              disabled={ocupado}
              required
            />
          </div>

          {erroServidor ? <Aviso tipo="erro" id="codigo-2fa-erro">{t(erroServidor)}</Aviso> : aviso ? <Aviso tipo="info">{t(aviso)}</Aviso> : null}

          <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="red-link"
              style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}
              disabled={ocupado}
              onClick={() => { setUsandoBackup((v) => !v); setCodigo2FA(''); setErroServidor(''); }}
            >
              {t(usandoBackup ? 'Usar código do autenticador' : 'Usar código de recuperação')}
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn" disabled={ocupado} onClick={voltarAoLogin}>{t('Voltar')}</button>
              <button className="btn btn--cta" type="submit" disabled={ocupado || !codigo2FA.trim()}>
                {ocupado ? <><span className="giro" aria-hidden="true" />{t('Verificando…')}</> : t('Verificar')}
              </button>
            </div>
          </div>
        </form>
      </LayoutAcesso>
    );
  }

  return (
    <LayoutAcesso>
      <form id="login" noValidate onSubmit={handleSubmit(enviar)} aria-busy={ocupado}>
        <div className="anim"><h1><Palavras texto="Ativos sob controle" /></h1></div>
        <p className="lead">{t('Entre com sua conta para acompanhar ativos, energia e água em tempo real.')}</p>

        <div className="fld">
          <label htmlFor="email"><span>{t('E-mail institucional')}</span></label>
          <input
            {...register('email')} id="email" className="inp" type="email" inputMode="email" placeholder={t('nome@empresa.com.br')}
            autoComplete="username" autoCapitalize="off" spellCheck={false} disabled={ocupado} required
            aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-erro' : undefined}
          />
          <ErroCampo id="email-erro" msg={errors.email?.message} />
        </div>
        <CampoSenha {...register('senha')} rotulo="Senha" id="senha" placeholder="••••••••••••" autoComplete="current-password" disabled={ocupado} required erro={errors.senha?.message} />

        {erroServidor ? <Aviso tipo="erro">{t(erroServidor)}</Aviso> : aviso ? <Aviso tipo="info">{t(aviso)}</Aviso> : null}

        <div className="row">
          <Link href="/recuperar-senha" className="red-link">{t('Esqueceu a senha?')}</Link>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn--cta" type="submit" disabled={ocupado}>{ocupado && !redirecionandoGoogle ? <><span className="giro" aria-hidden="true" />{t('Entrando…')}</> : t('Entrar')}</button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0 14px', opacity: 0.65, fontSize: 13 }} aria-hidden="true">
          <span style={{ flex: 1, height: 1, background: 'currentColor', opacity: 0.25 }} />
          <span>{t('ou')}</span>
          <span style={{ flex: 1, height: 1, background: 'currentColor', opacity: 0.25 }} />
        </div>

        <button
          type="button"
          className="btn"
          disabled={ocupado}
          onClick={entrarComGoogle}
          style={{ width: '100%', justifyContent: 'center', gap: 10 }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.3 14.32A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.32V6.58H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.42l4-3.1Z" />
            <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.58l4 3.1c.94-2.83 3.58-4.93 6.7-4.93Z" />
          </svg>
          <span>{t(redirecionandoGoogle ? 'Redirecionando para o Google…' : 'Entrar com Google')}</span>
        </button>
      </form>
    </LayoutAcesso>
  );
}
