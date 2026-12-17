import type { Metadata, Viewport } from 'next';
import './globals.css';
import './hydrovolt.css';
import { IdiomaProvider } from '@/components/IdiomaProvider';

export const metadata: Metadata = {
  title: 'EcoFluxo · Visão geral',
  description: 'Monitoramento de ativos, energia e água em tempo real.',
  // PWA (SP04): o manifest (instalar o app) fica só na página do técnico (app/campo/page.tsx): gestor e
  // consultor usam o painel no navegador, sem a opção de instalar. O modo offline (service worker) vale para todos.
  applicationName: 'EcoFluxo',
  icons: { icon: [{ url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' }, { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }], apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'EcoFluxo', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0B4A5A' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Instrument+Sans:wght@400;500;600&family=Source+Code+Pro:wght@400;500&display=swap"
        />
      </head>
      <body>
        {/* Idioma da interface (pt/en) para todas as páginas: contexto com t() e a escolha salva. */}
        <IdiomaProvider>{children}</IdiomaProvider>
      </body>
    </html>
  );
}
