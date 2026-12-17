'use client';
// Animações de entrada do painel.
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Entrada dos cards: `animar()` tira a classe .anim e devolve no quadro seguinte, para as animações
 * recomeçarem; ela sai sozinha 1,8 s depois. `gatilho` muda a cada animação (contadores recomeçam).
 */
export function useAnimacaoEntrada() {
  const [anim, setAnim] = useState(true);
  const [gatilho, setGatilho] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const animar = useCallback(() => {
    setGatilho((g) => g + 1);
    setAnim(false);
    requestAnimationFrame(() => setAnim(true));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAnim(false), 1800);
  }, []);
  useEffect(() => {
    timer.current = setTimeout(() => setAnim(false), 1800);
    return () => clearTimeout(timer.current);
  }, []);
  return { anim, gatilho, animar };
}

/** Classe .boot da primeira carga: sai 1,6 s depois da primeira resposta. */
export function useBoot(recebido: boolean) {
  const [boot, setBoot] = useState(true);
  useEffect(() => {
    if (!recebido || !boot) return;
    const t = setTimeout(() => setBoot(false), 1600);
    return () => clearTimeout(t);
  }, [recebido, boot]);
  return boot;
}
