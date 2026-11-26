import type { Metadata } from 'next';
import Login from '@/components/Login';

export const metadata: Metadata = { title: 'EcoFluxo · Entrar', robots: { index: false, follow: false } };

export default function Pagina() {
  return <Login />;
}
