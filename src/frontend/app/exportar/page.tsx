import type { Metadata } from 'next';
import Painel from '@/components/Painel';

export const metadata: Metadata = { title: 'EcoFluxo · Exportar dados' };

export default function Pagina() {
  return <Painel inicial="exportar" />;
}
