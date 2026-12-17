import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from './App'
import { strings } from './strings'

const indexHtml = readFileSync('index.html', 'utf8')
const tokensCss = readFileSync('src/tokens.css', 'utf8')

// Runs the inline script of the HTML shell, as the browser does before first paint.
function runPrePaintScript(systemDark: boolean) {
  const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1]
  if (!script) throw new Error('index.html has no inline script')
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: systemDark && q.includes('dark') }))
  new Function(script)()
}

// The CSS declarations of the first rule whose selector contains `selector`, inside `container` if given.
function block(css: string, selector: string) {
  const i = css.indexOf(selector)
  expect(i, `${selector} in tokens.css`).toBeGreaterThanOrEqual(0)
  return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i))
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-palette')
})
afterEach(() => vi.unstubAllGlobals())

describe('theme before first paint (R37.6, D179)', () => {
  it('opens dark when the system is dark and nothing was picked', () => {
    runPrePaintScript(true)
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  it('opens light when the system is light and nothing was picked', () => {
    runPrePaintScript(false)
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  it('applies a saved light pick over a dark system', () => {
    localStorage.setItem('theme', 'light')
    runPrePaintScript(true)
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  it('applies a saved palette', () => {
    localStorage.setItem('palette', 'antwarp')
    runPrePaintScript(false)
    expect(document.documentElement).toHaveAttribute('data-palette', 'antwarp')
  })

  it('falls back to crimson for an old burgundy', () => {
    localStorage.setItem('palette', 'burgundy')
    runPrePaintScript(false)
    expect(document.documentElement).toHaveAttribute('data-palette', 'crimson')
  })

  it('falls back to crimson for an unknown saved palette', () => {
    localStorage.setItem('palette', 'nope')
    runPrePaintScript(false)
    expect(document.documentElement).toHaveAttribute('data-palette', 'crimson')
  })
})

describe('Dark and Palette toggles', () => {
  function renderApp() {
    return render(
      <MemoryRouter initialEntries={['/about']}>
        <App />
      </MemoryRouter>,
    )
  }

  it('picking light on a dark system survives a reload', async () => {
    runPrePaintScript(true)
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: strings.themeToggle }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
    document.documentElement.removeAttribute('data-theme')
    runPrePaintScript(true) // the reload
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  it('picking Antwarp Blue survives a reload', async () => {
    runPrePaintScript(false)
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: strings.paletteToggle }))
    await userEvent.click(screen.getByRole('button', { name: strings.paletteNames.antwarp }))
    expect(document.documentElement).toHaveAttribute('data-palette', 'antwarp')
    document.documentElement.removeAttribute('data-palette')
    runPrePaintScript(false)
    expect(document.documentElement).toHaveAttribute('data-palette', 'antwarp')
  })

  it('has no axe violations', async () => {
    runPrePaintScript(false)
    const { container } = renderApp()
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('token file (D167, R37.7, R37.8)', () => {
  it('holds the light colours of the visual identity, paper #fffcfb (R41.2, D182)', () => {
    const root = block(tokensCss, ':root')
    const light = { accent: '#c8203c', tag: '#a3182f', paper: '#fffcfb', ink: '#3a2a2a', quiet: '#7a6d6d', rule: '#ecdede', popover: '#ffffff' }
    for (const [name, v] of Object.entries(light)) expect(root).toMatch(new RegExp(`--${name}:\\s*${v}\\b`))
  })

  it('holds the dark colours (R41.2)', () => {
    const dark = block(tokensCss, '[data-theme="dark"]')
    const colours = { paper: '#1b1617', ink: '#e6dcdc', quiet: '#9a8d8d', rule: '#3a2f30', popover: '#252021' }
    for (const [name, v] of Object.entries(colours)) expect(dark).toMatch(new RegExp(`--${name}:\\s*${v}\\b`))
    const system = tokensCss.slice(tokensCss.indexOf(':root:not([data-theme])'))
    for (const v of Object.values(colours)) expect(system).toContain(v)
  })

  it('holds type, spacing and motion values', () => {
    const root = block(tokensCss, ':root')
    expect(root).toContain('Hiragino Mincho ProN')
    expect(root).toMatch(/--space-1:\s*4px/)
    expect(root).toMatch(/--ease:\s*cubic-bezier\(\.2,\s*\.8,\s*\.2,\s*1\)/)
    expect(root).toMatch(/--dur-glide:\s*420ms/)
  })

  it('resolves every motion token to no animation under prefers-reduced-motion', () => {
    const rootMotion = [...block(tokensCss, ':root').matchAll(/(--dur-[\w-]+):/g)].map((m) => m[1])
    expect(rootMotion.length).toBeGreaterThan(0)
    const reduced = block(tokensCss.slice(tokensCss.indexOf('prefers-reduced-motion')), ':root')
    for (const name of rootMotion) expect(reduced).toMatch(new RegExp(`${name}:\\s*0ms`))
  })
})
