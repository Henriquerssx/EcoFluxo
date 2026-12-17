'use client';
// Idioma da interface no React: o provedor guarda o idioma (pt ou en) num contexto e `t(texto)` traduz
// na renderização com o dicionário e as regras de lib/idioma.ts. A escolha fica salva neste navegador
// (localStorage "ecofluxo.idioma") e define o lang do <html> e o título da aba.
//
// Regra única: quem RENDERIZA o texto chama t(). Props de texto entre componentes viajam em português
// (ex.: <Rb label="Fechar" />; o Rb aplica t() no aria-label). children já chegam traduzidos.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { idiomaSalvo, salvarIdioma, tituloNoIdioma, traduzirPara, type Idioma } from '@/lib/idioma';

export interface ContextoIdioma {
  idioma: Idioma;
  mudarIdioma: (i: Idioma) => void;
  /** Texto fixo da interface no idioma escolhido (pt devolve o próprio texto). */
  t: (texto: string) => string;
}

const ctx = createContext<ContextoIdioma>({ idioma: 'pt', mudarIdioma: () => {}, t: (s) => s });

export function IdiomaProvider({ children }: { children: ReactNode }) {
  // Começa em pt (igual ao HTML do servidor) e lê a escolha salva depois de montar, sem erro de hidratação.
  const [idioma, setIdioma] = useState<Idioma>('pt');
  useEffect(() => {
    if (idiomaSalvo() === 'en') { setIdioma('en'); salvarIdioma('en'); }
  }, []);
  const mudarIdioma = useCallback((i: Idioma) => { setIdioma(i); salvarIdioma(i); }, []);

  // Título da aba (vem do metadata de cada página, em pt): traduzido ao trocar o idioma ou a página.
  const pathname = usePathname();
  const titulo = useRef<{ original: string; escrito: string | null }>({ original: '', escrito: null });
  useEffect(() => {
    const atual = document.title, r = titulo.current;
    if (atual !== r.escrito) r.original = atual;
    const novo = tituloNoIdioma(idioma, r.original);
    if (novo !== atual) document.title = novo;
    r.escrito = novo;
  }, [idioma, pathname]);

  const valor = useMemo<ContextoIdioma>(() => ({ idioma, mudarIdioma, t: (s: string) => traduzirPara(idioma, s) }), [idioma, mudarIdioma]);
  return <ctx.Provider value={valor}>{children}</ctx.Provider>;
}

/** Idioma atual, troca de idioma e `t()`. Fora do provedor, fica em pt. */
export const useIdioma = () => useContext(ctx);
