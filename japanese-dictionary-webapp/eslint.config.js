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

// N4.6: no colour hex, font family or duration outside src/tokens.css.
const tokenMessage = 'Colour, type and motion values belong in src/tokens.css (N4.6).'
const tokenPatterns = {
  hex: '#[0-9a-fA-F]{3,8}\\b',
  font: '[Ff]ont-?[Ff]amily',
  duration: '(?<![\\w.-])\\d*\\.?\\d+m?s\\b',
}
const tokenRules = Object.values(tokenPatterns).flatMap((pattern) => [
  { selector: `Literal[value=/${pattern}/]`, message: tokenMessage },
  { selector: `TemplateElement[value.raw=/${pattern}/]`, message: tokenMessage },
]).concat([{ selector: 'Identifier[name=/^fontFamily$/]', message: tokenMessage }])

// N4.6 for stylesheets: a px or rem size other than 0 and a 1px border belongs in src/tokens.css.
// The query itself (the text from @media up to its brace) is skipped, because a media query cannot read a custom property;
// a value inside the block body is checked.
const sizeRule = {
  selector: 'Literal[value=/(?:^|\\n|\\{)(?:(?!@media)[^\\n{])*?(?<![\\w.-])(?:\\d*\\.\\d*[1-9]\\d*|[2-9]\\d*(?:\\.\\d+)?|1\\d+(?:\\.\\d+)?)(?:px|rem)\\b/]',
  message: 'Spacing and size values belong in src/tokens.css (N4.6).',
}

// N4.6 for components: an inline style holds only touchAction and custom properties (--x).
const inlineStyleRule = {
  selector: "JSXAttribute[name.name='style'] ObjectExpression > Property:not([key.value=/^--/]):not([key.name='touchAction']):not([key.name=/^--/])",
  message: 'Inline style values belong in a stylesheet and src/tokens.css (N4.6); only touchAction and custom properties stay inline.',
}

// Lets ESLint read a stylesheet: the whole file becomes one string literal the token rules can match.
const cssAsLiteral = {
  meta: { name: 'css-as-literal' },
  preprocess: (text) => [{ text: `export default ${JSON.stringify(text)}\n`, filename: 'style.js' }],
  postprocess: (messages) => messages.flat(),
  supportsAutofix: false,
}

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
    files: ['src/**/*.ts'],
    ignores: ['**/*.test.ts', 'src/test/**'],
    rules: { 'no-restricted-syntax': ['error', ...tokenRules] },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...uiLiteralRules, ...tokenRules, inlineStyleRule] },
  },
  {
    files: ['src/**/*.css'],
    ignores: ['src/tokens.css'],
    processor: cssAsLiteral,
  },
  {
    files: ['src/**/*.css/*.js'],
    rules: { 'no-restricted-syntax': ['error', ...tokenRules, sizeRule] },
  },
)
