'use client';
// Aviso do gestor(a) de facilities para os técnicos sobre um ativo (RF08 / RF09). O aviso entra na fila
// de campo dos técnicos do prédio, com o mesmo atendimento dos alertas: aberto -> em atendimento ->
// resolvido, com a correção e o número da OS da JLL.
import { useRef, useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AtivoTela } from '@/lib/tipos';
import { enviarAviso } from '@/lib/api';
import { esquemaAviso, type DadosAvisoForm } from '@/lib/validacao';
import { Icone, Rb, useDialogo } from './ui';
import { useIdioma } from './IdiomaProvider';

export function FormAviso({ ativos, ativoInicial, aoFechar, aoEnviar }: { ativos: AtivoTela[]; ativoInicial?: string; aoFechar: () => void; aoEnviar: (msg: string) => void }) {
  const { t } = useIdioma();
  const ref = useRef<HTMLElement>(null);
  const [erro, setErro] = useState('');
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<DadosAvisoForm>({
    resolver: zodResolver(esquemaAviso),
    defaultValues: { ativoId: ativoInicial ?? ativos[0]?.id ?? '', nivel: 'atencao', titulo: '', mensagem: '' },
  });
  const nivel = watch('nivel');

  useDialogo(ref, aoFechar, 'select, input');
  // Setas trocam a prioridade e levam o foco junto (padrão radio).
  const setas = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const novo = nivel === 'atencao' ? 'critico' : 'atencao';
    setValue('nivel', novo);
    e.currentTarget.parentElement?.querySelector<HTMLElement>('[data-nivel="' + novo + '"]')?.focus();
  };

  const enviar = async (dados: DadosAvisoForm) => {
    setErro('');
    try {
      await enviarAviso(dados);
      aoEnviar('Aviso enviado para a fila dos técnicos.');
      aoFechar();
    } catch (e) {
      setErro((e as Error).message);
    }
  };

  return (
    <>
      <div className="scrim" role="presentation" onClick={aoFechar} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="aviso-t" ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div><div className="eyebrow">{t('Aviso para os técnicos')}</div><h3 id="aviso-t">{t('Enviar aviso')}</h3></div>
          <Rb icone="x" label="Fechar" cls="rb--line" onClick={aoFechar} />
        </div>
        <p className="cap" style={{ margin: 0 }}>{t('Vai para a fila dos técnicos do prédio. Ao concluir, eles registram o atendimento e a OS da JLL.')}</p>
        <form noValidate onSubmit={handleSubmit(enviar)} className="form-col">
          <label className="fld">
            <span>{t('Ativo')}</span>
            <select className="sel sel--soft" {...register('ativoId')} aria-invalid={!!errors.ativoId} aria-describedby={errors.ativoId ? 'aviso-erro-ativo' : undefined} disabled={isSubmitting}>
              {ativos.map((a) => <option key={a.id} value={a.id}>{a.nome + ' · ' + a.codigo}</option>)}
            </select>
            {errors.ativoId ? <span className="fld-erro" id="aviso-erro-ativo" role="alert">{t(errors.ativoId.message ?? '')}</span> : null}
          </label>
          <div className="fld">
            <span id="aviso-nivel">{t('Prioridade')}</span>
            {/* Padrão radio: um Tab entra no grupo (na opção marcada) e as setas trocam a prioridade. */}
            <div className="toggles" role="radiogroup" aria-labelledby="aviso-nivel">
              {([['atencao', 'Atenção', 'tri'], ['critico', 'Crítico', 'oct']] as const).map(([v, rotulo, ic]) => (
                <button key={v} type="button" role="radio" aria-checked={nivel === v} tabIndex={nivel === v ? 0 : -1} data-nivel={v} onKeyDown={setas} className={'stchip' + (nivel === v ? ' stchip--' + v : '')} onClick={() => setValue('nivel', v)}>
                  <Icone n={ic} />{t(rotulo)}
                </button>
              ))}
            </div>
          </div>
          <label className="fld">
            <span>{t('Título')}</span>
            <input className="inp" placeholder={t('Ex.: Trocar o filtro do ar-condicionado')} maxLength={120} {...register('titulo')} aria-invalid={!!errors.titulo} aria-describedby={errors.titulo ? 'aviso-erro-titulo' : undefined} disabled={isSubmitting} />
            {errors.titulo ? <span className="fld-erro" id="aviso-erro-titulo" role="alert">{t(errors.titulo.message ?? '')}</span> : null}
          </label>
          <label className="fld">
            <span>{t('O que o técnico precisa saber')}</span>
            <textarea className="inp inp--area" rows={4} maxLength={1000} placeholder={t('Ex.: Filtro saturado na última inspeção. Trocar até sexta e conferir o dreno.')} {...register('mensagem')} aria-invalid={!!errors.mensagem} aria-describedby={errors.mensagem ? 'aviso-erro-msg' : undefined} disabled={isSubmitting} />
            {errors.mensagem ? <span className="fld-erro" id="aviso-erro-msg" role="alert">{t(errors.mensagem.message ?? '')}</span> : null}
          </label>
          {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{t(erro)}</div> : null}
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button className="btn btn--cta" style={{ flex: 1 }} type="submit" disabled={isSubmitting}><Icone n="megafone" cls="sm" />{t(isSubmitting ? 'Enviando…' : 'Enviar aviso')}</button>
            <button className="btn btn--soft" type="button" onClick={aoFechar}>{t('Cancelar')}</button>
          </div>
        </form>
      </aside>
    </>
  );
}
