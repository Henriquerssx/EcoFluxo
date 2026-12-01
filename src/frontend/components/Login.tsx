'use client';
// Login da plataforma (RF01 / RNF06), com react-hook-form + zod (mesmas regras do backend).
// O e-mail e a senha vão para o backend, que confere no Supabase Auth e devolve a sessão em um cookie
// HttpOnly (JWT assinado). Cada perfil cai direto na própria visão.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { entrar } from '@/lib/sessao';
import { inicioDo, podeAcessar, type Perfil } from '@/lib/acesso';
import { esquemaLogin, type DadosLogin } from '@/lib/validacao';
import { Icone, Palavras } from './ui';
import { Aviso, CampoSenha, ErroCampo, LayoutAcesso } from './acesso/Layout';
import { LunaAvatar } from './luna/Avatar';

/** Volta para a página pedida antes do login, se ela for do perfil; senão, a tela inicial do perfil. */
function destino(perfil: Perfil) {
  const volta = new URLSearchParams(location.search).get('volta') ?? '';
  const ok = volta.startsWith('/') && !volta.startsWith('//') && !volta.includes('\\') && podeAcessar(perfil, volta.split(/[?#]/)[0]);
  return ok ? volta : inicioDo(perfil);
}

export default function Login() {
  const [erroServidor, setErroServidor] = useState('');
  const [aviso, setAviso] = useState('');
  // Login aceito: o formulário fica travado enquanto a página do perfil carrega. Estado explícito, porque
  // o isSubmitSuccessful do react-hook-form também vira true quando o erro é tratado no catch.
  const [redirecionando, setRedirecionando] = useState(false);
  const { register, handleSubmit, setFocus, resetField, formState: { errors, isSubmitting } } = useForm<DadosLogin>({
    resolver: zodResolver(esquemaLogin),
    defaultValues: { email: '', senha: '' },
    reValidateMode: 'onChange',
  });

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has('sair')) setAviso('Sua sessão terminou. Entre de novo para continuar.');
    else if (q.has('senha-alterada')) setAviso('Senha alterada. Entre com a nova senha.');
    setFocus('email');
  }, [setFocus]);

  const enviar = async ({ email, senha }: DadosLogin) => {
    setErroServidor(''); setAviso('');
    try {
      const u = await entrar(email, senha);
      setRedirecionando(true);
      location.replace(destino(u.perfil));
    } catch (err) {
      setErroServidor((err as Error).message);
      resetField('senha');
      setFocus('senha');
    }
  };
  const ocupado = isSubmitting || redirecionando;

  return (
    <LayoutAcesso>
      <form id="login" noValidate onSubmit={handleSubmit(enviar)} aria-busy={ocupado} aria-describedby="login-lead">
        <div className="anim"><h1><Palavras texto="Ativos sob controle" /></h1></div>
        <p className="lead" id="login-lead">Monitoramento de ativos, energia e água em tempo real. Entre com a sua conta: cada perfil vê a sua visão da plataforma.</p>
        <details className="luna-login">
          <summary><LunaAvatar tam="xs" estado="happy" />Precisa de ajuda para entrar?</summary>
          <p>Oi, eu sou a <b>Luna</b>. Use o seu e-mail institucional e a senha da plataforma. Esqueceu a senha? Use o link abaixo: o link de troca chega no seu e-mail e vale por 1 hora. Depois de entrar, eu fico no canto da tela e respondo sobre os dados da sua visão.</p>
        </details>

        <div className="fld">
          <label htmlFor="email"><span>E-mail institucional</span></label>
          <input
            {...register('email')} id="email" className="inp" type="email" inputMode="email" placeholder="nome@empresa.com.br"
            autoComplete="username" autoCapitalize="off" spellCheck={false} disabled={ocupado}
            aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-erro' : undefined}
          />
          <ErroCampo id="email-erro" msg={errors.email?.message} />
        </div>
        <CampoSenha {...register('senha')} rotulo="Senha" id="senha" placeholder="••••••••••••" autoComplete="current-password" disabled={ocupado} erro={errors.senha?.message} />

        {erroServidor ? <Aviso tipo="erro">{erroServidor}</Aviso> : aviso ? <Aviso tipo="info">{aviso}</Aviso> : null}

        <div className="row">
          <Link href="/recuperar-senha" className="red-link">Esqueceu a senha?</Link>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn--cta" type="submit" disabled={ocupado}>{ocupado ? <><span className="giro" aria-hidden="true" />Entrando…</> : 'Entrar'}</button>
            {/* Atalho visual do mesmo envio: fora da ordem do teclado e oculto para leitores de tela, que
                encontram um único botão "Entrar". */}
            <button className="rb rb--accent" type="button" tabIndex={-1} aria-hidden="true" disabled={ocupado} onClick={() => void handleSubmit(enviar)()}><Icone n="ur" cls="sm" /></button>
          </div>
        </div>
      </form>
    </LayoutAcesso>
  );
}
