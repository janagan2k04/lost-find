// ESLint flat config for the API: recommended JS and TypeScript rules, with formatting
// rules turned off so Prettier owns formatting.
import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'src/generated/', 'coverage/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  prettierConfig,
  {
    // Express tells error handlers apart by their four parameters, so unused ones stay, prefixed "_".
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'api/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
);
