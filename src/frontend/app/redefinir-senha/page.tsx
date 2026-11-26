import type { Metadata } from 'next';
import RedefinirSenha from '@/components/RedefinirSenha';

export const metadata: Metadata = { title: 'EcoFluxo · Nova senha', robots: { index: false, follow: false } };

export default function Pagina() {
  return <RedefinirSenha />;
}
