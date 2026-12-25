import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'docs/**',
      'prototipo/**',
      '.claude/**',
      '.agents/**',
      '.specify/**',
      'specs/**',
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/out/**',
      '**/coverage/**',
      '**/test-results/**',
      '**/playwright-report/**',
      'frontend/next-env.d.ts',
      // Violaciones deliberadas de las reglas de capas.
      'backend/test/architecture/casos/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // Un dominio no consulta la red (contracts/reglas-capas.md): «fetch» es global y no se importa.
    files: ['backend/src/dominios/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          globals: [{ name: 'fetch', message: 'Use un puerto de «utilitarios/».' }],
          checkGlobalObject: true,
        },
      ],
    },
  },
);
