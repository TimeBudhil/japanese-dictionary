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

describe('token lint rule (N4.6)', () => {
  const cwd = process.cwd()

  it('fails a hex colour in a component', async () => {
    const messages = await lint(`export const c = { color: '#c8203c' }\n`, `${cwd}/src/pages/Bad.tsx`)
    expect(messages.length).toBeGreaterThan(0)
  })

  it('fails a font family in a component', async () => {
    const messages = await lint(`export const c = { fontFamily: 'Georgia, serif' }\n`, `${cwd}/src/pages/Bad.tsx`)
    expect(messages.length).toBeGreaterThan(0)
  })

  it('fails a duration in a component', async () => {
    const messages = await lint(`export const c = { transition: 'opacity 220ms' }\n`, `${cwd}/src/pages/Bad.tsx`)
    expect(messages.length).toBeGreaterThan(0)
  })

  it('fails a hex colour, font family and duration in a stylesheet', async () => {
    for (const css of ['a { color: #c8203c; }', 'a { font-family: Georgia, serif; }', 'a { transition: opacity 0.22s; }']) {
      const messages = await lint(css, `${cwd}/src/pages/Bad.css`)
      expect(messages.length, css).toBeGreaterThan(0)
    }
  })

  it('fails a px or rem size in a stylesheet, but not 0, a 1px border or a media query', async () => {
    for (const css of ['a { width: 44px; }', 'a { margin: 0 auto; padding: 1.5rem; }', 'a { grid-template-columns: 1fr 280px; }']) {
      expect((await lint(css, `${cwd}/src/pages/Bad.css`)).length, css).toBeGreaterThan(0)
    }
    const fine = 'a { margin: 0; border-bottom: 1px solid var(--rule); width: min(var(--w), 86%); }\n@media (max-width: 760px) {\n  a { color: red; }\n}\n'
    expect(await lint(fine, `${cwd}/src/pages/Good.css`)).toHaveLength(0)
  })

  it('allows var() uses and a stylesheet with no literal values', async () => {
    const messages = await lint(
      'a { color: var(--accent); transition: opacity var(--dur-popover); }',
      `${cwd}/src/pages/Good.css`,
    )
    expect(messages).toHaveLength(0)
  })

  it('allows the values inside the token file', async () => {
    const messages = await lint(
      ':root { --accent: #c8203c; --font: Georgia, serif; --dur-popover: 200ms; }',
      `${cwd}/src/tokens.css`,
    )
    expect(messages).toHaveLength(0)
  })

  it('fails an inline style colour, border or size in a component, but allows touchAction and custom properties', async () => {
    for (const value of [`{ color: 'red' }`, `{ border: '1px solid currentColor' }`, `{ width: 44 }`, `{ padding: '8px' }`]) {
      const messages = await lint(`export const A = () => <div style={${value}} />\n`, `${cwd}/src/pages/Bad.tsx`)
      expect(messages.length, value).toBeGreaterThan(0)
    }
    const fine = `export const A = () => <div style={{ touchAction: 'none', '--row-index': 3 } as React.CSSProperties} />\n`
    expect(await lint(fine, `${cwd}/src/pages/Good.tsx`)).toHaveLength(0)
  })

  it('fails a hard-coded value inside an @media block, including on the query line, but allows the breakpoint', async () => {
    for (const css of [
      '@media (max-width: 760px) {\n  a { width: 44px; }\n}\n',
      '@media (max-width: 760px) { a { width: 44px; } }\n',
      '@media (max-width: 760px) {\n  a { margin: 1.5rem; }\n}\n',
    ]) {
      expect((await lint(css, `${cwd}/src/pages/Bad.css`)).length, css).toBeGreaterThan(0)
    }
    const fine = '@media (max-width: 760px) {\n  a { width: var(--w); margin: 0; }\n}\n'
    expect(await lint(fine, `${cwd}/src/pages/Good.css`)).toHaveLength(0)
  })

  it('runs in the same lint run as the strings rule', async () => {
    const messages = await lint(
      `export const A = () => <button style={{ color: '#fff' }}>Search now</button>\n`,
      `${cwd}/src/pages/Bad.tsx`,
    )
    const texts = messages.map((m) => m.message)
    expect(texts.some((t) => t.includes('N4.5'))).toBe(true)
    expect(texts.some((t) => t.includes('N4.6'))).toBe(true)
  })
})
