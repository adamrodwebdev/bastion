/**
 * @file Lint rules (ESLint flat config): the recommended JavaScript and Vue rules.
 * Formatting is Prettier's job, so eslint-config-prettier turns the style rules off.
 */

import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default [
  {
    ignores: [
      'dist/**',
      'dist-*/**',
      'release/**',
      'standalone/**',
      'test-results/**',
      'playwright-report/**',
      // Claude Code's own folder: other sessions' worktrees are copies of the repository.
      '.claude/**',
    ],
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // __TARGET__: the build target (web, crazygames, poki, playgama), set by vite.config.js.
      globals: { ...globals.browser, __TARGET__: 'readonly', __APP_VERSION__: 'readonly' },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
  {
    files: ['scripts/**', 'tests/**', 'build/**', 'e2e/**', '*.config.js', 'vite.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['src/services/textures.worker.js'],
    languageOptions: { globals: { ...globals.worker } },
  },
  prettier,
];
