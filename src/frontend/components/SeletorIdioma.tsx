'use client';
// Tag "en · pt" do topo do painel: troca o idioma da interface (lib/idioma.ts) e lembra a escolha
// neste navegador.
import { useEffect, useState } from 'react';
import { aplicarIdioma, idiomaSalvo, type Idioma } from '@/lib/idioma';

export function SeletorIdioma() {
  const [idioma, setIdioma] = useState<Idioma>('pt');
  useEffect(() => {
    const salvo = idiomaSalvo();
    setIdioma(salvo);
    if (salvo === 'en') aplicarIdioma('en');
  }, []);
  const mudar = (i: Idioma) => { if (i !== idioma) { setIdioma(i); aplicarIdioma(i); } };
  return (
    <div className="idioma" role="group" aria-label="Idioma / Language" translate="no">
      <button type="button" lang="en" aria-pressed={idioma === 'en'} onClick={() => mudar('en')}>en</button>
      <span aria-hidden="true">·</span>
      <button type="button" lang="pt-BR" aria-pressed={idioma === 'pt'} onClick={() => mudar('pt')}>pt</button>
    </div>
  );
}
