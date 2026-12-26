const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*', 'expo-env.d.ts'] },
  // i18next's documented API is its default export.
  { rules: { 'import/no-named-as-default-member': 'off' } },
  {
    // Layering rule: screens and components never touch SQLite directly.
    files: ['app/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['expo-sqlite', '@/database/*', '@/repositories/*'] },
      ],
    },
  },
]);
