import type { Metadata } from 'next';
import { AcessoNegado } from '@/components/AcessoNegado';

export const metadata: Metadata = { title: 'EcoFluxo · Acesso negado' };

export default function Pagina() {
  return <AcessoNegado />;
}
