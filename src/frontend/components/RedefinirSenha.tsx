'use client';
// Nova senha a partir do link do e-mail. O Supabase devolve o token no fragmento da URL (#access_token),
// que nunca vai para o servidor nos logs de acesso; a página o lê, tira da barra de endereço e manda
// ao backend junto com a nova senha. Depois da troca, as sessões abertas dessa conta deixam de valer.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { redefinirSenha } from '@/lib/sessao';
import { esquemaRedefinir, forcaSenha, type DadosRedefinir } from '@/lib/validacao';
import { Icone } from './ui';
import { Aviso, CampoSenha, LayoutAcesso } from './acesso/Layout';
import { useIdioma } from './IdiomaProvider';

type Estado = { fase: 'lendo' } | { fase: 'pronto'; token: string } | { fase: 'invalido'; motivo: string };

export default function RedefinirSenha() {
  const { t } = useIdioma();
  const [estado, setEstado] = useState<Estado>({ fase: 'lendo' });
  const [erroServidor, setErroServidor] = useState('');
  const { register, handleSubmit, watch, setFocus, formState: { errors, isSubmitting } } = useForm<DadosRedefinir>({
    resolver: zodResolver(esquemaRedefinir), defaultValues: { senha: '', confirmacao: '' }, reValidateMode: 'onChange',
  });

  useEffect(() => {
    const h = new URLSearchParams(location.hash.slice(1));
    // O token sai da barra de endereço e do histórico do navegador.
    if (location.hash) history.replaceState(null, '', location.pathname);
    const token = h.get('access_token');
    if (token && h.get('type') === 'recovery') setEstado({ fase: 'pronto', token });
    else setEstado({ fase: 'invalido', motivo: h.get('error_code') === 'otp_expired' ? 'Este link expirou.' : 'Este link de redefinição é inválido ou já foi usado.' });
  }, []);
  useEffect(() => { if (estado.fase === 'pronto') setFocus('senha'); }, [estado.fase, setFocus]);

  const forca = forcaSenha(watch('senha') ?? '');

  const enviar = async ({ senha }: DadosRedefinir) => {
    if (estado.fase !== 'pronto') return;
    setErroServidor('');
    try {
      await redefinirSenha(estado.token, senha);
      location.replace('/login?senha-alterada=1');
    } catch (err) {
      setErroServidor((err as Error).message);
    }
  };

  return (
    <LayoutAcesso>
      <form noValidate onSubmit={handleSubmit(enviar)} aria-busy={isSubmitting}>
        <h1>{t('Crie uma nova senha')}</h1>
        {estado.fase === 'invalido' ? (
          <>
            <Aviso tipo="erro">{t(estado.motivo)} {t('Peça um novo link para continuar.')}</Aviso>
            <div className="row"><Link href="/login" className="red-link">{t('Voltar ao login')}</Link><Link href="/recuperar-senha" className="btn btn--cta">{t('Pedir novo link')}</Link></div>
          </>
        ) : (
          <>
            <p className="lead" id="regra-senha">{t('Mínimo de 10 caracteres, com letras e números. Não repita senhas de outros sites.')}</p>
            <CampoSenha {...register('senha')} rotulo="Nova senha" id="senha" autoComplete="new-password" required disabled={isSubmitting || estado.fase !== 'pronto'} erro={errors.senha?.message} />
            <div className={'forca n' + forca.nivel} aria-live="polite">
              <span className="barras" aria-hidden="true"><i /><i /><i /><i /></span>
              <small>{forca.nivel ? t('Força da senha: ' + forca.rotulo) : ' '}</small>
            </div>
            <CampoSenha {...register('confirmacao')} rotulo="Repita a nova senha" id="confirmacao" autoComplete="new-password" required disabled={isSubmitting || estado.fase !== 'pronto'} erro={errors.confirmacao?.message} />
            {erroServidor ? <Aviso tipo="erro">{t(erroServidor)}</Aviso> : null}
            <div className="row">
              <Link href="/login" className="red-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icone n="arrowL" cls="xs" />{t('Voltar ao login')}</Link>
              <button className="btn btn--cta" type="submit" disabled={isSubmitting || estado.fase !== 'pronto'}>{isSubmitting ? <><span className="giro" aria-hidden="true" />{t('Salvando…')}</> : t('Salvar nova senha')}</button>
            </div>
          </>
        )}
      </form>
    </LayoutAcesso>
  );
}
