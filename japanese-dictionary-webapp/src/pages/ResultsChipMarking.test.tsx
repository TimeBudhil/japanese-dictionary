import { readFileSync } from 'node:fs'

const resultsCss = readFileSync('src/pages/Results.css', 'utf8')
const tokensCss = readFileSync('src/tokens.css', 'utf8')

function body(css: string, selector: string) {
  const i = css.indexOf(selector + ' {')
  expect(i, `${selector} rule`).toBeGreaterThanOrEqual(0)
  return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i))
}

describe('active filter chip marking (R44.3)', () => {
  const pressed = () => body(resultsCss, ".type-chips .btn[aria-pressed='true']")

  it('marks a pressed chip with the accent border and text, and a weight the hover state lacks', () => {
    expect(pressed()).toMatch(/border-color:\s*var\(--accent\)/)
    expect(pressed()).toMatch(/color:\s*var\(--accent\)/)
    expect(pressed()).toMatch(/font-weight:\s*var\(--weight-tag\)/)
  })

  it('takes every colour from tokens, so dark mode and every palette inherit the marking', () => {
    expect(pressed()).not.toMatch(/#[0-9a-f]{3,8}\b|rgb/i)
    expect(tokensCss).toMatch(/--accent:/)
    expect(body(tokensCss, ':root[data-theme="dark"]')).toMatch(/--paper:/)
  })
})
