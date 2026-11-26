'use client';
// Aviso do gestor(a) de facilities para os técnicos sobre um ativo (RF08 / RF09). O aviso entra na fila
// de campo dos técnicos do prédio, com o mesmo atendimento dos alertas: aberto -> em atendimento ->
// resolvido, com a correção e o número da OS da JLL.
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AtivoTela } from '@/lib/tipos';
import { enviarAviso } from '@/lib/api';
import { esquemaAviso, type DadosAvisoForm } from '@/lib/validacao';
import { Icone, Rb } from './ui';

export function FormAviso({ ativos, ativoInicial, aoFechar, aoEnviar }: { ativos: AtivoTela[]; ativoInicial?: string; aoFechar: () => void; aoEnviar: (msg: string) => void }) {
  const ref = useRef<HTMLElement>(null);
  const [erro, setErro] = useState('');
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<DadosAvisoForm>({
    resolver: zodResolver(esquemaAviso),
    defaultValues: { ativoId: ativoInicial ?? ativos[0]?.id ?? '', nivel: 'atencao', titulo: '', mensagem: '' },
  });
  const nivel = watch('nivel');

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('select, input')?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [aoFechar]);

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
      <div className="scrim" onClick={aoFechar} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="aviso-t" ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div><div className="eyebrow">Aviso para os técnicos</div><h3 id="aviso-t">Enviar aviso</h3></div>
          <Rb icone="x" label="Fechar" cls="rb--line" onClick={aoFechar} />
        </div>
        <p className="cap" style={{ margin: 0 }}>O aviso aparece na fila de campo dos técnicos do prédio. Eles registram o atendimento e o número da OS da JLL ao concluir.</p>
        <form noValidate onSubmit={handleSubmit(enviar)} className="form-col">
          <label className="fld">
            <span>Ativo</span>
            <select className="sel sel--soft" {...register('ativoId')} disabled={isSubmitting}>
              {ativos.map((a) => <option key={a.id} value={a.id}>{a.nome + ' · ' + a.codigo}</option>)}
            </select>
            {errors.ativoId ? <span className="fld-erro" role="alert">{errors.ativoId.message}</span> : null}
          </label>
          <div className="fld">
            <span id="aviso-nivel">Prioridade</span>
            <div className="toggles" role="radiogroup" aria-labelledby="aviso-nivel">
              {([['atencao', 'Atenção', 'tri'], ['critico', 'Crítico', 'oct']] as const).map(([v, t, ic]) => (
                <button key={v} type="button" role="radio" aria-checked={nivel === v} className={'stchip' + (nivel === v ? ' stchip--' + v : '')} aria-pressed={nivel === v} onClick={() => setValue('nivel', v)}>
                  <Icone n={ic} />{t}
                </button>
              ))}
            </div>
          </div>
          <label className="fld">
            <span>Título</span>
            <input className="inp" placeholder="Ex.: Trocar o filtro do ar-condicionado" maxLength={120} {...register('titulo')} aria-invalid={!!errors.titulo} disabled={isSubmitting} />
            {errors.titulo ? <span className="fld-erro" role="alert">{errors.titulo.message}</span> : null}
          </label>
          <label className="fld">
            <span>O que o técnico precisa saber</span>
            <textarea className="inp inp--area" rows={4} maxLength={1000} placeholder="Ex.: Filtro saturado na última inspeção. Trocar até sexta e conferir o dreno." {...register('mensagem')} aria-invalid={!!errors.mensagem} disabled={isSubmitting} />
            {errors.mensagem ? <span className="fld-erro" role="alert">{errors.mensagem.message}</span> : null}
          </label>
          {erro ? <div className="err" role="alert"><Icone n="oct" cls="sm" />{erro}</div> : null}
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button className="btn btn--cta" style={{ flex: 1 }} type="submit" disabled={isSubmitting}><Icone n="megafone" cls="sm" />{isSubmitting ? 'Enviando…' : 'Enviar aviso'}</button>
            <button className="btn btn--soft" type="button" onClick={aoFechar}>Cancelar</button>
          </div>
        </form>
      </aside>
    </>
  );
}
