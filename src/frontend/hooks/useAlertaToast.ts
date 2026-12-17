'use client';
// Aviso de alerta na tela (alerta novo, escalonado ou aviso da gestão, vindo do /api/eventos): nível com
// cor, ícone e palavra; dura mais quanto mais grave e não é coberto por um menos grave.
import { useCallback, useEffect, useRef, useState } from 'react';

export type NivelToast = 'critico' | 'atencao' | 'aviso';
export type AlertaToast = { id: string | null; nivel: NivelToast; rotulo: string; titulo: string; ativo: string; n: number };
export const DURACAO_TOAST: Record<NivelToast, number> = { critico: 15000, atencao: 10000, aviso: 8000 };
export const PESO_TOAST: Record<NivelToast, number> = { critico: 3, atencao: 2, aviso: 1 };

/** Converte o evento "alerta" do SSE no aviso da tela (null quando não deve aparecer, ex.: resolvido). */
export function alertaDoEvento(dados: string): Omit<AlertaToast, 'n'> | null {
  try {
    const a = JSON.parse(dados) as { id?: string; evento?: string; tipo?: string; severidade?: string; titulo?: string; ativo?: string };
    if (!a.titulo || !a.evento || a.evento === 'resolvido') return null;
    const subiu = a.evento === 'escalonado' || a.evento === 'agravado';
    const nivel: NivelToast = subiu || a.severidade === 'Crítico' ? 'critico' : a.tipo === 'aviso' ? 'aviso' : 'atencao';
    const rotulo = subiu ? 'Subiu para Crítico' : nivel === 'critico' ? (a.tipo === 'aviso' ? 'Aviso crítico' : 'Alerta crítico') : nivel === 'aviso' ? 'Aviso' : 'Alerta de atenção';
    // Título curto: sem o código do dispositivo entre parênteses (o ativo já diz onde é).
    return { id: a.id ?? null, nivel, rotulo, titulo: a.titulo.replace(/\s*\([^)]*\)\s*$/, ''), ativo: a.ativo ?? '' };
  } catch {
    return null; // evento sem dados
  }
}

export function useAlertaToast() {
  const [alertaToast, setAlertaToast] = useState<AlertaToast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fecharAlertaToast = useCallback(() => { clearTimeout(timer.current); setAlertaToast(null); }, []);
  /** (Re)agenda o fim do aviso: ao aparecer, pela gravidade; ao tirar o mouse de cima, em 4 s. */
  const agendarAlertaToast = useCallback((nivel: NivelToast, ms = DURACAO_TOAST[nivel]) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAlertaToast(null), ms);
  }, []);
  /** Mouse em cima: o aviso não some. */
  const segurarAlertaToast = useCallback(() => clearTimeout(timer.current), []);
  const mostrarAlerta = useCallback((novo: Omit<AlertaToast, 'n'>) => {
    setAlertaToast((atual) => {
      if (atual && PESO_TOAST[atual.nivel] > PESO_TOAST[novo.nivel]) return atual;
      return { ...novo, n: (atual?.n ?? 0) + 1 };
    });
  }, []);
  useEffect(() => { if (alertaToast) agendarAlertaToast(alertaToast.nivel); }, [alertaToast, agendarAlertaToast]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return { alertaToast, mostrarAlerta, fecharAlertaToast, agendarAlertaToast, segurarAlertaToast };
}
