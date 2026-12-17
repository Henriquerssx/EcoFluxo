'use client';
// Aviso rápido no rodapé (toast de confirmação): some sozinho em 3,8 s; um aviso novo reinicia o tempo.
import { useCallback, useEffect, useRef, useState } from 'react';

export const DURACAO_AVISO = 3800;

export function useAvisoRapido() {
  const [toast, setToast] = useState<{ msg: string; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const aviso = useCallback((msg: string) => {
    clearTimeout(timer.current);
    setToast((t) => ({ msg, n: (t?.n ?? 0) + 1 }));
    timer.current = setTimeout(() => setToast(null), DURACAO_AVISO);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { toast, aviso };
}
