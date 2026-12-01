import type { Metadata, Viewport } from 'next';
import { RegistrarPwa } from '../components/RegistrarPwa';
import './globals.css';
import './hydrovolt.css';

export const metadata: Metadata = {
  title: 'EcoFluxo · Visão geral',
  description: 'Visão geral do portfólio: leituras dos sensores da bancada, energia e água, com dados ao vivo do broker MQTT e do Supabase.',
  applicationName: 'EcoFluxo',
  appleWebApp: {
    capable: true,
    title: 'EcoFluxo',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b3d35',
};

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
        <RegistrarPwa />
        {children}
      </body>
    </html>
  );
}
