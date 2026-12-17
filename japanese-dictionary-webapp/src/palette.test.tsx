import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from './App'

const tokensCss = readFileSync('src/tokens.css', 'utf8')
const resultsCss = readFileSync('src/pages/Results.css', 'utf8')
const indexHtml = readFileSync('index.html', 'utf8')

const LIGHT_PAPER = '#fffcfb'
const DARK_PAPER = '#1b1617'
const INK_DARK = '#e6dcdc'

// The six combinations of R37.7 (D205, D208): id, name, accent, tag, dark-mode accent.
const combos = [
  { id: 'crimson', name: 'Crimson', accent: '#c8203c', tag: '#a3182f', darkAccent: '#c8203c' },
  { id: 'diamine', name: 'Diamine Green', accent: '#1a7444', tag: '#1c4286', darkAccent: '#1a7444' },
  { id: 'rosolanc', name: 'Rosolanc Purple', accent: '#b73f74', tag: '#005b8d', darkAccent: '#b73f74' },
  { id: 'antwarp', name: 'Antwarp Blue', accent: '#007190', tag: '#59256a', darkAccent: '#007190' },
  { id: 'ochre', name: 'Ochre Red', accent: '#ab544d', tag: '#1c4286', darkAccent: '#ab544d' },
  { id: 'carmine', name: 'Carmine Red', accent: '#a62c37', tag: '#4f4086', darkAccent: '#b8343f' },
]

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// The declarations of the rule whose selector list is exactly one of `selectors`.
function rule(css: string, selector: string) {
  const i = css.indexOf(selector)
  expect(i, `${selector} in css`).toBeGreaterThanOrEqual(0)
  return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i))
}

function renderApp(path = '/about') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.setAttribute('data-theme', 'light')
  document.documentElement.setAttribute('data-palette', 'crimson')
})

describe('palette menu (R43.2, D205)', () => {
  it('opens six swatches from the Palette icon, the current one pressed, and Esc closes it', async () => {
    const user = userEvent.setup()
    renderApp()
    const palette = screen.getByRole('button', { name: 'Palette' })
    expect(palette).toHaveAttribute('aria-expanded', 'false')
    await user.click(palette)
    expect(palette).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('dialog', { name: 'Palette' })
    const swatches = within(menu).getAllByRole('button')
    expect(swatches.map((b) => b.textContent)).toEqual(combos.map((c) => c.name))
    expect(within(menu).getByRole('button', { name: 'Crimson' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(menu).getByRole('button', { name: 'Antwarp Blue' })).toHaveAttribute('aria-pressed', 'false')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Palette' })).toBeNull()
    expect(palette).toHaveFocus()
    expect(palette).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes on an outside click', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    await user.click(screen.getByRole('heading', { name: 'About', level: 2 }))
    expect(screen.queryByRole('dialog', { name: 'Palette' })).toBeNull()
  })

  it('closes when another popover opens, and the reverse', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    await user.click(screen.getByRole('button', { name: 'Search options' }))
    expect(screen.queryByRole('dialog', { name: 'Palette' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Options' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    expect(screen.queryByRole('dialog', { name: 'Options' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Palette' })).toBeInTheDocument()
  })

  it('picking Antwarp Blue sets data-palette, marks it pressed, closes, and survives a reload (R37.7)', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    await user.click(screen.getByRole('button', { name: 'Antwarp Blue' }))
    expect(document.documentElement).toHaveAttribute('data-palette', 'antwarp')
    expect(localStorage.getItem('palette')).toBe('antwarp')
    expect(screen.queryByRole('dialog', { name: 'Palette' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    expect(screen.getByRole('button', { name: 'Antwarp Blue' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Crimson' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows the current palette pressed after a reload from the saved choice', async () => {
    const user = userEvent.setup()
    document.documentElement.setAttribute('data-palette', 'ochre')
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    expect(screen.getByRole('button', { name: 'Ochre Red' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('has no axe violations with the menu open', async () => {
    const user = userEvent.setup()
    const { container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    expect(await axe(container)).toHaveNoViolations()
  })

  it('opens from the menu panel below the bar breakpoint too', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const panel = screen.getByRole('dialog', { name: 'Menu' })
    await user.click(within(panel).getByRole('button', { name: 'Palette' }))
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Carmine Red' }))
    expect(document.documentElement).toHaveAttribute('data-palette', 'carmine')
  })
})

describe('saved palette before first paint (R37.7)', () => {
  function runScript() {
    const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? ''
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    document.documentElement.removeAttribute('data-palette')
    new Function(script)()
  }
  afterEach(() => vi.unstubAllGlobals())

  it.each(combos)('accepts $id', ({ id }) => {
    localStorage.setItem('palette', id)
    runScript()
    expect(document.documentElement).toHaveAttribute('data-palette', id)
  })

  it.each(['burgundy', 'nope'])('falls back to crimson for %s', (saved) => {
    localStorage.setItem('palette', saved)
    runScript()
    expect(document.documentElement).toHaveAttribute('data-palette', 'crimson')
  })
})

describe('palette tokens (R37.7, D208, N4.1)', () => {
  const block = (id: string) => rule(tokensCss, `[data-palette="${id}"] {`)

  it.each(combos)('$name holds its accent and tag in one block', ({ id, accent, tag }) => {
    expect(block(id)).toMatch(new RegExp(`--accent:\\s*${accent}\\b`))
    expect(block(id)).toMatch(new RegExp(`--tag:\\s*${tag}\\b`))
  })

  it('has no Burgundy block any more', () => {
    expect(tokensCss).not.toContain('burgundy')
  })

  it("gives only Carmine Red a different dark accent, #b8343f", () => {
    const dark = rule(tokensCss, ':root[data-theme="dark"] [data-palette="carmine"]')
    expect(dark).toMatch(/--accent:\s*#b8343f/)
    expect(tokensCss.match(/#b8343f/g)).toHaveLength(2) // data-theme rule and system-dark media rule
  })

  it.each(combos)('$name: accent and tag are at least 4.5:1 on the light paper', ({ accent, tag }) => {
    expect(contrast(accent, LIGHT_PAPER)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(tag, LIGHT_PAPER)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(combos)('$name: dark accent is at least 3:1 on the dark paper, tag text (--ink) at least 4.5:1', ({ darkAccent }) => {
    expect(contrast(darkAccent, DARK_PAPER)).toBeGreaterThanOrEqual(3)
    expect(contrast(INK_DARK, DARK_PAPER)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(combos)('$name: dark accent is at least 3:1 on the dark popover, ink and quiet at least 4.5:1 (D216)', ({ darkAccent }) => {
    const popover = rule(tokensCss, ':root[data-theme="dark"]').match(/--popover:\s*(#[0-9a-f]{6})/)![1]
    expect(contrast(darkAccent, popover)).toBeGreaterThanOrEqual(3)
    expect(contrast(INK_DARK, popover)).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#9a8d8d', popover)).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#7a6d6d', LIGHT_PAPER)).toBeGreaterThanOrEqual(4.5)
  })

  it('renders tags and part-of-speech labels in --ink with the tag colour as border, in dark mode only', () => {
    const dark = rule(resultsCss, ':root[data-theme="dark"] .tag')
    expect(dark).toMatch(/color:\s*var\(--ink\)/)
    expect(dark).toMatch(/border(-color)?:[^;]*var\(--tag\)/)
    expect(resultsCss).toContain(':root[data-theme="dark"] .pos')
    expect(resultsCss).toContain(':root:not([data-theme]) .tag')
    // Light mode keeps the tag colour as text.
    expect(rule(resultsCss, '.tag {')).toMatch(/color:\s*var\(--tag\)/)
  })
})
