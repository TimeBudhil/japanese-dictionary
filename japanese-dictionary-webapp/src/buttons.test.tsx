import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from './App'

const buttonsCss = readFileSync('src/buttons.css', 'utf8')
const tokensCss = readFileSync('src/tokens.css', 'utf8')
const CLASSES = ['btn', 'btn-text', 'btn-icon']

function rule(css: string, selector: string) {
  const i = css.indexOf(selector + ' {')
  expect(i, `${selector} in buttons.css`).toBeGreaterThanOrEqual(0)
  return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i))
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return f === 'vendor' || f === 'test' ? [] : sourceFiles(p)
    return p.endsWith('.tsx') && !p.endsWith('.test.tsx') ? [p] : []
  })
}

describe('every button is styled (R41.1, D193)', () => {
  const pages = ['/', '/about', '/history', '/lists', '/premade', '/search?q=taberu', '/kanji/猫', '/word/1358280']

  it.each(pages)('every button on %s carries .btn, .btn-text or .btn-icon', async (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )
    await screen.findAllByRole('link')
    // open the tools so their buttons count too
    for (const t of screen.queryAllByRole('button', { expanded: false })) await userEvent.click(t)
    const buttons = screen.queryAllByRole('button')
    for (const b of buttons) {
      expect(CLASSES.some((c) => b.classList.contains(c)), `${path}: <button> "${b.textContent || b.getAttribute('aria-label')}"`).toBe(true)
    }
  })

  it('every <button> in the source names one of the classes, so states that need data are covered', () => {
    for (const file of sourceFiles('src')) {
      const src = readFileSync(file, 'utf8')
      for (const m of src.matchAll(/<button\b[^>]*?(?:=>[^>]*?)*>/gs)) {
        const tag = src.slice(m.index, src.indexOf('>', src.indexOf('type=', m.index)) + 1)
        expect(tag, file).toMatch(/className=(?:"|\{)[^"}]*\bbtn(?:-text|-icon)?\b/)
      }
    }
  })
})

describe('button styles (R41.1, D193)', () => {
  it('has one base reset for every button', () => {
    const base = rule(buttonsCss, 'button')
    expect(base).toMatch(/font:\s*inherit/)
    expect(base).toMatch(/cursor:\s*pointer/)
  })

  it('turns a .btn border and text accent on hover', () => {
    expect(rule(buttonsCss, '.btn')).toMatch(/border:\s*1px solid var\(--rule\)/)
    const hover = rule(buttonsCss, '.btn:hover:not(:disabled)')
    expect(hover).toMatch(/border-color:\s*var\(--accent\)/)
    expect(hover).toMatch(/color:\s*var\(--accent\)/)
  })

  it('makes .btn-text look like a link', () => {
    const t = rule(buttonsCss, '.btn-text')
    expect(t).toMatch(/color:\s*var\(--accent\)/)
    expect(t).toMatch(/border:\s*0/)
    expect(rule(buttonsCss, '.btn-text:hover:not(:disabled)')).toMatch(/text-decoration:\s*underline/)
  })

  it('keeps .btn-icon quiet until hover or open', () => {
    expect(rule(buttonsCss, '.btn-icon')).toMatch(/color:\s*var\(--quiet\)/)
    const active = rule(buttonsCss, '.btn-icon:hover,\n.btn-icon[aria-expanded=\'true\']')
    expect(active).toMatch(/color:\s*var\(--accent\)/)
  })

  it('keeps every colour in the token file', () => {
    expect(buttonsCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(tokensCss).toContain('--paper')
  })
})
