import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

// N4.5: no UI string literal outside src/strings.ts.
const uiLiteralRules = [
  {
    selector: 'JSXText[value=/\\S/]',
    message: 'UI text belongs in src/strings.ts (N4.5).',
  },
  {
    selector: 'JSXAttribute[name.name=/^(placeholder|title|alt|aria-label|aria-placeholder|aria-description|label)$/] > Literal',
    message: 'UI text belongs in src/strings.ts (N4.5).',
  },
  {
    selector: 'JSXAttribute > JSXExpressionContainer > Literal[value=/\\S/]',
    message: 'UI text belongs in src/strings.ts (N4.5).',
  },
]

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'src/vendor'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...uiLiteralRules] },
  },
)
