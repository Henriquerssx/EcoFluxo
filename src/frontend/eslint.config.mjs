// ESLint (config flat) com as regras do Next (core-web-vitals), de TypeScript e de acessibilidade.
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';
import jsxA11y from 'eslint-plugin-jsx-a11y';

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

// Acessibilidade (WCAG 2.2 AA): o plugin jsx-a11y já vem registrado pelo eslint-config-next, que só
// liga meia dúzia de regras como aviso. Aqui entra o conjunto "strict" inteiro como erro.
// Ajustes, com o motivo:
// - no-autofocus: o foco automático só aparece em telas de um campo só (código 2FA, confirmar senha),
//   onde é o próximo passo esperado; fica como aviso para ser revisto caso a caso.
// - label-has-associated-control: os rótulos usam htmlFor e o texto fica num <span> interno; a regra
//   aceita qualquer das duas formas (assert "either") e olha 3 níveis para dentro.
// - control-has-associated-label: os nomes acessíveis vêm de t(...) (expressão), que a regra não lê;
//   gera falso positivo em todo botão traduzido. A cobertura real fica nos testes com axe (tests/a11y).
const a11y = {
  ...jsxA11y.flatConfigs.strict.rules,
  'jsx-a11y/no-autofocus': ['warn', { ignoreNonDOM: true }],
  'jsx-a11y/label-has-associated-control': ['error', { assert: 'either', depth: 3 }],
  'jsx-a11y/control-has-associated-label': 'off',
};

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'public/**', 'next-env.d.ts', 'coverage/**'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  { files: ['**/*.{js,jsx,ts,tsx,mjs}'], rules: a11y },
];

export default config;
