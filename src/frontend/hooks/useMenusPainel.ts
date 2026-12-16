'use client';
// Menus do cabeçalho do painel: menu do perfil, lista do sino, menu lateral e busca. Fecham ao clicar
// fora e com Esc (na ordem: menu, menu lateral e busca; a Luna aberta cuida do próprio Esc).
import { useEffect, useRef, useState, type RefObject } from 'react';

export function useMenusPainel(lunaAberta: boolean) {
  const [menu, setMenu] = useState(false);
  const [sino, setSino] = useState(false);
  const [lateral, setLateral] = useState(false);
  const [busca, setBusca] = useState(false);
  const buscaRef = useRef<HTMLInputElement>(null);

  // Fecha a lista do sino ao clicar fora dela ou com Esc.
  useEffect(() => {
    if (!sino) return;
    const f = (e: MouseEvent) => { const t = e.target as Element; if (!t.closest('.sino-menu') && !t.closest('.ib-sino')) setSino(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setSino(false); };
    document.addEventListener('click', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('click', f); document.removeEventListener('keydown', k); };
  }, [sino]);

  // Fecha o menu do perfil ao clicar fora dele.
  useEffect(() => {
    if (!menu) return;
    const f = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest('.menu') || t.closest('header .avatar')) return;
      setMenu(false);
    };
    document.addEventListener('click', f);
    return () => document.removeEventListener('click', f);
  }, [menu]);

  // Esc fecha, na ordem: menu, menu lateral e busca.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || lunaAberta) return;
      if (menu) setMenu(false); else if (lateral) setLateral(false); else if (busca) setBusca(false);
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [menu, lateral, busca, lunaAberta]);

  // Busca aberta: o foco vai para o campo.
  useEffect(() => { if (busca) buscaRef.current?.focus(); }, [busca]);

  return { menu, setMenu, sino, setSino, lateral, setLateral, busca, setBusca, buscaRef };
}

/**
 * Foco de um menu suspenso ou painel que abre por cima (WCAG 2.4.3): ao abrir, o foco vai para o primeiro
 * item, para quem usa teclado não ter de atravessar a página até ele; ao fechar com o foco lá dentro (Esc,
 * escolha de um item), volta para o botão que abriu. Fechar clicando em outro lugar não rouba o foco.
 */
export function useFocoAoAbrir(aberto: boolean, painel: RefObject<HTMLElement | null>, gatilho: RefObject<HTMLElement | null>) {
  const antes = useRef(aberto);
  useEffect(() => {
    if (aberto && !antes.current) {
      painel.current?.querySelector<HTMLElement>('button:not([disabled]), a[href], input:not([disabled])')?.focus();
    } else if (!aberto && antes.current) {
      const ativo = document.activeElement;
      if (!ativo || ativo === document.body || painel.current?.contains(ativo)) gatilho.current?.focus();
    }
    antes.current = aberto;
  }, [aberto, painel, gatilho]);
}
