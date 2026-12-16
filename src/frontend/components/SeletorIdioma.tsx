'use client';
// Tag "en · pt" do topo do painel: troca o idioma da interface (contexto de components/IdiomaProvider.tsx)
// e lembra a escolha neste navegador.
import type { Idioma } from '@/lib/idioma';
import { useIdioma } from './IdiomaProvider';

export function SeletorIdioma() {
  const { idioma, mudarIdioma } = useIdioma();
  const mudar = (i: Idioma) => { if (i !== idioma) mudarIdioma(i); };
  return (
    <div className="idioma" role="group" aria-label="Idioma / Language" translate="no">
      <button type="button" lang="en" aria-pressed={idioma === 'en'} onClick={() => mudar('en')}>en</button>
      <span aria-hidden="true">·</span>
      <button type="button" lang="pt-BR" aria-pressed={idioma === 'pt'} onClick={() => mudar('pt')}>pt</button>
    </div>
  );
}
