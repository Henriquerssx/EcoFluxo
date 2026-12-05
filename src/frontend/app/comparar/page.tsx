import type { Metadata } from 'next';
import Painel from '@/components/Painel';

export const metadata: Metadata = { title: 'EcoFluxo · Comparar edifícios' };

export default function Pagina() {
  return <Painel inicial="comparar" />;
}
