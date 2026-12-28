import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default defineConfig(
  // Generated files: not our code.
  globalIgnores(['playwright-report/', 'test-results/']),
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      // Lets rules read TypeScript types, so they know what returns a Promise.
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      // Catches a missing await.
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
  },
);
