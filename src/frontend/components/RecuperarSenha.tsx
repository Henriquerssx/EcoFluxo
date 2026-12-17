'use client';
// "Esqueci a senha": pede o e-mail e o backend manda, pelo Supabase Auth, um link para criar uma nova
// senha. A resposta é sempre a mesma, exista a conta ou não, para não revelar quem está cadastrado.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { recuperarSenha } from '@/lib/sessao';
import { esquemaRecuperar, type DadosRecuperar } from '@/lib/validacao';
import { Icone } from './ui';
import { Aviso, ErroCampo, LayoutAcesso } from './acesso/Layout';
import { useIdioma } from './IdiomaProvider';

export default function RecuperarSenha() {
  const { t } = useIdioma();
  const [erroServidor, setErroServidor] = useState('');
  const [enviado, setEnviado] = useState('');
  const { register, handleSubmit, setFocus, formState: { errors, isSubmitting } } = useForm<DadosRecuperar>({
    resolver: zodResolver(esquemaRecuperar), defaultValues: { email: '' }, reValidateMode: 'onChange',
  });
  useEffect(() => { setFocus('email'); }, [setFocus]);

  const enviar = async ({ email }: DadosRecuperar) => {
    setErroServidor('');
    try { setEnviado(await recuperarSenha(email)); } catch (err) { setErroServidor((err as Error).message); }
  };

  return (
    <LayoutAcesso>
      <form noValidate onSubmit={handleSubmit(enviar)} aria-busy={isSubmitting}>
        <h1>{t('Esqueceu a senha?')}</h1>
        <p className="lead">{t('Digite o e-mail da sua conta. Se ele estiver cadastrado, enviaremos um link válido por 1 hora.')}</p>
        {enviado ? (
          <Aviso tipo="ok">{t(enviado)}</Aviso>
        ) : (
          <>
            <div className="fld">
              <label htmlFor="email"><span>{t('E-mail institucional')}</span></label>
              <input
                {...register('email')} id="email" className="inp" type="email" inputMode="email" placeholder={t('nome@empresa.com.br')}
                autoComplete="username" autoCapitalize="off" spellCheck={false} disabled={isSubmitting} required
                aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-erro' : undefined}
              />
              <ErroCampo id="email-erro" msg={errors.email?.message} />
            </div>
            {erroServidor ? <Aviso tipo="erro">{t(erroServidor)}</Aviso> : null}
          </>
        )}
        <div className="row">
          <Link href="/login" className="red-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icone n="arrowL" cls="xs" />{t('Voltar ao login')}</Link>
          {enviado ? null : <button className="btn btn--cta" type="submit" disabled={isSubmitting}>{isSubmitting ? <><span className="giro" aria-hidden="true" />{t('Enviando…')}</> : t('Enviar link')}</button>}
        </div>
      </form>
    </LayoutAcesso>
  );
}
