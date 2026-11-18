import type { Config } from 'tailwindcss';

// Tema com a identidade HydroVolt (as mesmas variáveis de app/hydrovolt.css), para as próximas
// telas usarem utilitários como bg-deep, text-muted, rounded-card ou font-display.
// O reset do Tailwind (preflight) fica desligado: o visual atual vem de hydrovolt.css, que tem o
// seu próprio reset, e assim a Visão geral continua idêntica.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        red: '#E30613',
        base: '#0B4A5A',
        deep: '#072F3A',
        aqua: { DEFAULT: '#0E8F85', bright: '#3DD3C4' },
        mist: '#DCEEEE',
        page: '#E9EEEF',
        panel: '#F5F7F7',
        soft: { DEFAULT: '#EEF2F3', 2: '#E1E8EA' },
        line: { DEFAULT: '#D3DBDE', strong: '#738891' },
        ink: { DEFAULT: '#0C1C22', 2: '#2B3D44' },
        muted: '#44575E',
        faint: '#9AAAB0',
        ok: { DEFAULT: '#13774A', bg: '#E2F2EA' },
        warn: { DEFAULT: '#8A5300', bg: '#F7EBD9' },
        crit: { DEFAULT: '#D5001C', bg: '#FCE6E9' },
        vinho: '#740337',
      },
      fontFamily: {
        display: ['Sora', 'Instrument Sans', 'system-ui', 'sans-serif'],
        text: ['Instrument Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['Source Code Pro', 'ui-monospace', 'Consolas', 'monospace'],
      },
      borderRadius: { moldura: '30px', card: '24px', md: '16px', sm: '12px' },
      boxShadow: {
        pop: '0 24px 60px -18px rgba(7,47,58,.28), 0 4px 14px -6px rgba(7,47,58,.14)',
        lift: '0 18px 34px -18px rgba(7,47,58,.32)',
      },
    },
  },
  plugins: [],
};

export default config;
