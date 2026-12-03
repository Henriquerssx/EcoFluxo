import type { Metadata } from 'next';
import Painel from '@/components/Painel';

export const metadata: Metadata = { title: 'EcoFluxo · Validar fatura' };

export default function Pagina() {
  return <Painel inicial="faturas" />;
}
