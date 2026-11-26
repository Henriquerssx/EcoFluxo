import type { Metadata } from 'next';
import RecuperarSenha from '@/components/RecuperarSenha';

export const metadata: Metadata = { title: 'EcoFluxo · Recuperar senha', robots: { index: false, follow: false } };

export default function Pagina() {
  return <RecuperarSenha />;
}
