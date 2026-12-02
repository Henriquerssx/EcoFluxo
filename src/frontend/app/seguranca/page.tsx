import type { Metadata } from 'next';
import Seguranca from '@/components/Seguranca';

export const metadata: Metadata = { title: 'EcoFluxo · Segurança (2FA)', robots: { index: false, follow: false } };

export default function Pagina() {
  return <Seguranca />;
}