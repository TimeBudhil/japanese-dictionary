import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { readFileSync } from 'node:fs'
import { App } from './App'
import { searchRequests } from './test/server'

function Where() {
  const l = useLocation()
  return <output data-testid="where">{l.pathname + l.search}</output>
}

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Where />
      <App />
    </MemoryRouter>,
  )
}

afterEach(() => vi.unstubAllGlobals())

describe('home page (R37.1)', () => {
  it('shows the seal, the search and the word of the day, with no top-bar links or toggles', async () => {
    renderApp('/')
    expect(screen.getByRole('link', { name: 'Dictionary home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search…')).toBe(screen.getByRole('searchbox'))
    expect(await screen.findByRole('link', { name: '食べる' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'History' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Lists' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Dark' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Palette' })).toBeNull()
  })

  it('links to About', () => {
    renderApp('/')
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
  })

  it('has no accessibility violations', async () => {
    const { container } = renderApp('/')
    await screen.findByRole('link', { name: '食べる' })
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('top bar (R37.3)', () => {
  it('has the seal, search, links and toggles on every other page', async () => {
    const { container } = renderApp('/about')
    const bar = screen.getByRole('banner')
    expect(within(bar).getByRole('link', { name: 'Dictionary home' })).toHaveAttribute('href', '/')
    expect(within(bar).getByRole('searchbox')).toBeInTheDocument()
    expect(within(bar).getByRole('link', { name: 'History' })).toHaveAttribute('href', '/history')
    expect(within(bar).getByRole('link', { name: 'Lists' })).toHaveAttribute('href', '/lists')
    expect(within(bar).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    expect(within(bar).getByRole('button', { name: 'Dark' })).toBeInTheDocument()
    expect(within(bar).getByRole('button', { name: 'Palette' })).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('opens each page, and the seal opens home', async () => {
    const user = userEvent.setup()
    renderApp('/about')
    await user.click(screen.getByRole('link', { name: 'History' }))
    expect(screen.getByTestId('where')).toHaveTextContent('/history')
    expect(screen.getByRole('heading', { name: 'History' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Lists' }))
    expect(screen.getByRole('heading', { name: 'My lists' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'About' }))
    expect(screen.getByRole('heading', { name: 'About' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Dictionary home' }))
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/$/)
    expect(await screen.findByRole('heading', { name: 'Word of the day' })).toBeInTheDocument()
  })

  it('toggles dark and palette from the bar', async () => {
    const user = userEvent.setup()
    renderApp('/about')
    await user.click(screen.getByRole('button', { name: 'Dark' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    await user.click(screen.getByRole('button', { name: 'Palette' }))
    expect(document.documentElement).toHaveAttribute('data-palette', 'burgundy')
  })
})

describe('one search input (R37.2)', () => {
  it('keeps the same DOM node and text from home to the top bar', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const input = screen.getByRole('searchbox')
    await user.type(input, 'taberu')
    await user.keyboard('{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(within(screen.getByRole('banner')).getByRole('searchbox')).toBe(input)
    expect(input).toHaveValue('taberu')
  })
})

describe('glide and reduced motion (R37.8)', () => {
  const realRect = Element.prototype.getBoundingClientRect
  function stubMotion(reduced: boolean) {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduced && q.includes('reduce') }))
    document.documentElement.style.setProperty('--dur-glide', '420ms') // tokens.css is not loaded in tests
    // jsdom has no layout: give every box a size so there is somewhere to glide from and to.
    Element.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20)
    const animate = vi.fn(() => ({ cancel() {}, finished: Promise.resolve() }))
    Element.prototype.animate = animate as unknown as Element['animate']
    return animate
  }
  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate
    Element.prototype.getBoundingClientRect = realRect
  })

  async function search() {
    const user = userEvent.setup()
    renderApp('/')
    await user.type(screen.getByRole('searchbox'), 'taberu')
    await user.keyboard('{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
  }

  it('animates only transform and opacity when the input moves', async () => {
    const animate = stubMotion(false)
    await search()
    expect(animate).toHaveBeenCalled()
    const calls = animate.mock.calls as unknown as [Record<string, unknown>[]][]
    for (const [frames] of calls) {
      for (const frame of frames) {
        const props = Object.keys(frame).filter((k) => k !== 'offset' && k !== 'easing')
        expect(props.every((p) => p === 'transform' || p === 'opacity')).toBe(true)
      }
    }
  })

  it('runs no animation under reduced motion', async () => {
    const animate = stubMotion(true)
    await search()
    expect(animate).not.toHaveBeenCalled()
  })
})

describe('IME composition (R37.8)', () => {
  beforeEach(() => {
    searchRequests.length = 0
  })

  it('makes no request for the Enter that confirms a composition', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const input = screen.getByRole('searchbox')
    await user.type(input, 'たべ')
    fireEvent.compositionStart(input)
    await user.keyboard('{Enter}')
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/$/)
    expect(searchRequests).toHaveLength(0)
    fireEvent.compositionEnd(input)
    await act(() => new Promise((r) => setTimeout(r, 10)))
    await user.keyboard('{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests).toHaveLength(1)
  })
})

describe('top bar layout and icon toggles (R43.1, R43.2, D194, D195)', () => {
  const tokens = readFileSync('src/tokens.css', 'utf8')
  const layoutCss = readFileSync('src/pages/Layout.css', 'utf8')

  it('orders the seal, the search form and the nav group, with the toggles inside the nav', () => {
    renderApp('/about')
    const bar = screen.getByRole('banner')
    const [seal, form, nav] = Array.from(bar.children)
    expect(seal).toBe(within(bar).getByRole('link', { name: 'Dictionary home' }))
    expect(form).toBe(within(bar).getByRole('search'))
    expect(nav).toBe(within(bar).getByRole('navigation'))
    expect(within(nav as HTMLElement).getByRole('button', { name: 'Dark' })).toBeInTheDocument()
    expect(within(nav as HTMLElement).getByRole('button', { name: 'Palette' })).toBeInTheDocument()
  })

  it('shows each toggle as an icon with no visible text, and Dark flips aria-pressed and the theme', async () => {
    const user = userEvent.setup()
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.removeAttribute('data-palette')
    renderApp('/about')
    const dark = screen.getByRole('button', { name: 'Dark' })
    const palette = screen.getByRole('button', { name: 'Palette' })
    for (const b of [dark, palette]) {
      expect(b.querySelector('svg')).not.toBeNull()
      expect(b.textContent).toBe('')
    }
    expect(dark).toHaveAttribute('aria-pressed', 'false')
    await user.click(dark)
    expect(dark).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(palette).toHaveAttribute('aria-pressed', 'false')
    await user.click(palette)
    expect(palette).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement).toHaveAttribute('data-palette', 'burgundy')
  })

  it('keeps the 560 px cap and the 960 px breakpoint in tokens, mirrored by the media query', () => {
    expect(tokens).toMatch(/--bar-search-max:\s*560px/)
    expect(tokens).toMatch(/--breakpoint-bar:\s*960px/)
    expect(tokens).not.toContain('--bar-search-width')
    expect(layoutCss).toContain('@media (min-width: 960px)')
    expect(layoutCss).toContain('var(--bar-search-max)')
  })
})
