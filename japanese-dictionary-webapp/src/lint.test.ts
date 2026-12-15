import { ESLint } from 'eslint'

async function lint(code: string, filePath: string) {
  const eslint = new ESLint()
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages.filter((m) => m.ruleId === 'no-restricted-syntax')
}

describe('strings lint rule (N4.5)', () => {
  it('fails a UI string literal in a component outside the strings file', async () => {
    const messages = await lint(
      `export const A = () => <button>Search now</button>\n`,
      `${process.cwd()}/src/pages/Bad.tsx`,
    )
    expect(messages.length).toBeGreaterThan(0)
  })

  it('fails a UI string literal in a JSX attribute', async () => {
    const messages = await lint(
      `export const A = () => <input placeholder="Search" />\n`,
      `${process.cwd()}/src/pages/Bad.tsx`,
    )
    expect(messages.length).toBeGreaterThan(0)
  })

  it('allows the same text inside the strings file', async () => {
    const messages = await lint(
      `export const strings = { search: 'Search now' }\n`,
      `${process.cwd()}/src/strings.ts`,
    )
    expect(messages).toHaveLength(0)
  })
})
