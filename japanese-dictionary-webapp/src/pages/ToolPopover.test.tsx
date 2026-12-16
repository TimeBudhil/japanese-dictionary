import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { strings } from '../strings'
import { searchRequests, server } from '../test/server'

const tokensCss = readFileSync('src/tokens.css', 'utf8')
const popoverCss = readFileSync('src/pages/ToolPopover.css', 'utf8')
const visualIdentity = readFileSync('../docs/VISUAL-IDENTITY.md', 'utf8')

function Where() {
  const l = useLocation()
  return <output data-testid="where">{l.pathname + l.search}</output>
}

function renderApp(path = '/about') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Where />
      <App />
    </MemoryRouter>,
  )
}

const tools = [strings.drawButton, strings.radicalPickerButton, strings.searchOptions]
const tool = (name: string) => screen.getByRole('button', { name })

describe('tool icons (R38.1, R37.1)', () => {
  it.each(['/', '/about', '/history'])('shows the three tool icons beside the search on %s', (path) => {
    renderApp(path)
    const form = screen.getByRole('search')
    for (const name of tools) {
      const icon = within(form).getByRole('button', { name })
      expect(icon).toHaveClass('btn-icon')
      expect(icon).toHaveAttribute('aria-expanded', 'false')
      expect(icon.querySelector('svg')).not.toBeNull()
    }
  })

  it('renders an opened popover as an overlay container under the search form', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(tool(strings.searchOptions))
    const popover = screen.getByRole('dialog', { name: strings.optionsTitle })
    expect(popover).toHaveClass('tool-popover')
    expect(screen.getByRole('search')).toContainElement(popover)
    expect(tool(strings.searchOptions)).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('open and close (R38.2, D190)', () => {
  it('opening one popover closes another', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(tool(strings.searchOptions))
    expect(screen.getByRole('dialog', { name: strings.optionsTitle })).toBeInTheDocument()
    await user.click(tool(strings.radicalPickerButton))
    expect(screen.queryByRole('dialog', { name: strings.optionsTitle })).toBeNull()
    expect(screen.getByRole('dialog', { name: strings.radicalPickerHeading })).toBeInTheDocument()
    expect(tool(strings.searchOptions)).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes on a click on page text, and on the icon again', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(tool(strings.searchOptions))
    await user.click(screen.getByRole('heading', { name: 'About', level: 2 }))
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(tool(strings.searchOptions))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.click(tool(strings.searchOptions))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('stays open on a click in the search input, so a learner can type with a tool open (D190)', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(tool(strings.radicalPickerButton))
    await user.click(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), 'ab')
    expect(screen.getByRole('dialog', { name: strings.radicalPickerHeading })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('ab')
  })

  it('closes on Esc and returns focus to its icon', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(tool(strings.searchOptions))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(tool(strings.searchOptions)).toHaveFocus()
  })

  it('moves focus into the popover it opens, by keyboard', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.tab() // the seal
    tool(strings.searchOptions).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('dialog', { name: strings.optionsTitle })).toContainElement(document.activeElement as HTMLElement)
  })
})

describe('options popover (R38.4, D181)', () => {
  it('holds the type selector and language toggle, and the form has no <details>', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/')
    expect(screen.queryByRole('checkbox', { name: 'Names' })).toBeNull()
    await user.click(tool(strings.searchOptions))
    const popover = screen.getByRole('dialog', { name: strings.optionsTitle })
    expect(within(popover).getByRole('checkbox', { name: 'Names' })).toBeInTheDocument()
    expect(within(popover).getByRole('radio', { name: 'Japanese' })).toBeInTheDocument()
    expect(container.querySelector('details')).toBeNull()
  })

  it('sends types=names after Names is picked in the popover and Enter is pressed', async () => {
    searchRequests.length = 0
    const user = userEvent.setup()
    renderApp('/')
    await user.type(screen.getByRole('searchbox'), 'taberu')
    await user.click(tool(strings.searchOptions))
    await user.click(screen.getByRole('checkbox', { name: 'Names' }))
    await user.type(screen.getByRole('searchbox'), '{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests[0].searchParams.getAll('types')).toEqual(['names'])
  })
})

describe('accessibility (R38.5, N4.1)', () => {
  it.each(tools)('has no axe violations with %s open', async (name) => {
    const user = userEvent.setup()
    const { container } = renderApp('/')
    await user.click(tool(name))
    await screen.findByRole('dialog')
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('Phosphor icons (R38.6)', () => {
  it('credits Phosphor on the About page with an MIT licence link', () => {
    renderApp('/about')
    const item = screen.getByText('Phosphor Icons', { selector: 'strong' }).closest('li')!
    expect(within(item).getByRole('link', { name: 'MIT' })).toHaveAttribute('href', 'https://opensource.org/licenses/MIT')
  })

  it('sends no icon request when the tools open', async () => {
    const urls: string[] = []
    server.events.on('request:start', ({ request }) => urls.push(request.url))
    const user = userEvent.setup()
    renderApp('/')
    for (const name of tools) await user.click(tool(name))
    expect(urls.filter((u) => /phosphor|\.svg/i.test(u))).toEqual([])
  })
})

describe('popover surface (R41.4, D182)', () => {
  const rule = (css: string, selector: string) => {
    const i = css.indexOf(selector + ' {')
    expect(i, `${selector} rule`).toBeGreaterThanOrEqual(0)
    return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i))
  }

  it('uses the popover surface, a rule border, a 4px radius, the shadow and 200ms motion, all by token', () => {
    const body = rule(popoverCss, '.tool-popover')
    expect(body).toMatch(/background:\s*var\(--popover\)/)
    expect(body).toMatch(/border:\s*1px solid var\(--rule\)/)
    expect(body).toMatch(/border-radius:\s*var\(--radius-popover\)/)
    expect(body).toMatch(/box-shadow:\s*var\(--shadow-popover\)/)
    expect(body).toMatch(/animation:[^;]*var\(--dur-popover\)/)
    expect(body).toMatch(/position:\s*absolute/)
    expect(rule(tokensCss, ':root')).toMatch(/--radius-popover:\s*4px/)
    expect(rule(tokensCss, ':root')).toMatch(/--shadow-popover:/)
    expect(rule(tokensCss, ':root')).toMatch(/--dur-popover:\s*200ms/)
  })

  it('runs no animation under reduced motion', () => {
    const reduced = tokensCss.slice(tokensCss.indexOf('prefers-reduced-motion'))
    expect(reduced).toMatch(/--dur-popover:\s*0ms/)
  })

  it('spans the width under the input below 760px', () => {
    const narrow = popoverCss.slice(popoverCss.indexOf('@media (max-width: 760px)'))
    expect(narrow).toMatch(/\.tool-popover\s*\{[^}]*(width|inline-size):\s*100%/s)
  })

  it('is recorded in VISUAL-IDENTITY as the exception to no shadows, with its token', () => {
    expect(visualIdentity).toMatch(/shadow/i)
    expect(visualIdentity).toMatch(/--shadow-popover/)
    expect(visualIdentity).not.toMatch(/no cards, boxes or shadows/)
  })
})
