import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules', 'coverage'] },
  js.configs.recommended, // the standard set of "this is probably a bug" rules
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node }, // tells ESLint that process, Buffer, fetch... exist in Node
    },
    rules: {
      // Unused variables are usually mistakes. Names starting with _ are allowed on purpose.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      eqeqeq: 'error', // always use === instead of ==
      'prefer-const': 'error', // use const when a variable is never reassigned
      'no-console': 'warn', // use the logger instead
    },
  },
];
