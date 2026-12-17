// Testes unitários (Vitest + jsdom). Os testes ficam ao lado do código, em arquivos *.test.ts(x).
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// No Windows, o terminal pode abrir a pasta como "c:\..." e o Vitest resolver os módulos como "C:/...":
// com as duas grafias, o mesmo módulo carrega duas vezes e os testes não acham a suíte. A raiz vai
// sempre com a letra do drive em maiúscula.
const raiz = fileURLToPath(new URL('./', import.meta.url)).replace(/^[a-z]:/, (d) => d.toUpperCase());

export default defineConfig({
  root: raiz,
  resolve: { alias: { '@': raiz } },
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'jsdom',
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules/**', '.next/**'],
    // APIs do navegador que faltam no jsdom (matchMedia, scrollTo).
    setupFiles: ['./tests/setup.ts'],
  },
});
