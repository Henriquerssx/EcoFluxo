import type { Metadata } from 'next';
import Painel from '@/components/Painel';

export const metadata: Metadata = { title: 'EcoFluxo · Fila de campo' };

export default function Pagina() {
  return <Painel inicial="campo" />;
}
