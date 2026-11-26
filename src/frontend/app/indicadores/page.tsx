import type { Metadata } from 'next';
import Painel from '@/components/Painel';

export const metadata: Metadata = { title: 'EcoFluxo · Indicadores' };

export default function Pagina() {
  return <Painel inicial="indicadores" />;
}
