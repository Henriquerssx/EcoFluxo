import type { Metadata } from 'next';
import Painel from '@/components/Painel';

// Só o técnico instala o app (PWA): o manifest fica nesta página, e o navegador oferece instalar aqui.
export const metadata: Metadata = { title: 'EcoFluxo · Fila de campo', manifest: '/manifest.webmanifest' };

export default function Pagina() {
  return <Painel inicial="campo" />;
}
