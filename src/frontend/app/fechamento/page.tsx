import type { Metadata } from 'next';
import Painel from '@/components/Painel';

export const metadata: Metadata = { title: 'EcoFluxo · Fechamento de ontem' };

export default function Pagina() {
  return <Painel inicial="fechamento" />;
}
