const tsParser = require('@typescript-eslint/parser');
module.exports = [{ ignores: ['android/**', 'node_modules/**', '.expo/**'] }, {
  files: ['**/*.{ts,tsx}'], languageOptions: { parser: tsParser }, rules: {
    'no-console': 'error', 'no-debugger': 'error'
  }
}];
