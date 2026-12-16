'use client';
// Tela aberta do painel e do app de campo, ligadas à URL (voltar/avançar do navegador funcionam).
import { useEffect, useState } from 'react';
import type { AbaCampo } from '@/components/Campo';

export type Tela = 'visao' | 'ativos' | 'alertas' | 'limites' | 'fechamento' | 'indicadores' | 'comparar' | 'faturas' | 'exportar' | 'campo';
export const ROTA: Record<Tela, string> = { visao: '/', ativos: '/ativos', alertas: '/alertas', limites: '/limites', fechamento: '/fechamento', indicadores: '/indicadores', comparar: '/comparar', faturas: '/faturas', exportar: '/exportar', campo: '/campo' };
export const telaDaRota = (caminho: string): Tela => (Object.entries(ROTA).find(([, r]) => r !== '/' && caminho.startsWith(r))?.[0] as Tela | undefined) ?? 'visao';

export type NavCampo = { aba: AbaCampo; alerta: string | null };

/** Tela do app de campo na URL: /campo, /campo?tela=alertas|conta ou /campo?alerta=<id>. */
export function lerCampo(busca: string | null = typeof location === 'undefined' ? null : location.search): NavCampo {
  if (busca === null) return { aba: 'inicio', alerta: null };
  const q = new URLSearchParams(busca), t = q.get('tela'), alerta = q.get('alerta');
  return { aba: alerta ? 'alertas' : t === 'alertas' || t === 'conta' ? t : 'inicio', alerta };
}

/** URL de uma tela do app de campo (inverso de lerCampo). */
export const urlCampo = (aba: AbaCampo, alerta: string | null = null) =>
  '/campo' + (alerta ? '?alerta=' + encodeURIComponent(alerta) : aba !== 'inicio' ? '?tela=' + aba : '');

export function useNavegacaoPainel(inicial: Tela) {
  const [tela, setTela] = useState<Tela>(inicial);
  const [campoNav, setCampoNav] = useState<NavCampo>({ aba: 'inicio', alerta: null });
  // Voltar e avançar do navegador trocam a tela.
  useEffect(() => {
    const f = () => { setTela(telaDaRota(location.pathname)); setCampoNav(lerCampo()); };
    setCampoNav(lerCampo());
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);
  return { tela, setTela, campoNav, setCampoNav };
}
