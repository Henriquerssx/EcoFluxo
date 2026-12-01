'use client';

import { useEffect } from 'react';

/** Registra o Service Worker em HTTPS/localhost para permitir instalação da plataforma como PWA. */
export function RegistrarPwa() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const seguro = window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!seguro) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Falha silenciosa: a plataforma continua operando normalmente no navegador.
    });
  }, []);

  return null;
}
