import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'

const layoutCss = readFileSync('src/pages/Layout.css', 'utf8').replace(/\/\*[^]*?\*\//g, '')

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

function rule(selector: string) {
  const block = [...layoutCss.matchAll(/([^{}]+)\{([^}]*)\}/g)].find((m) =>
    m[1].split(',').some((part) => part.trim() === selector),
  )
  expect(block, `${selector} in Layout.css`).toBeDefined()
  return block![2]
}

describe('nav links (R43.5, D204)', () => {
  it('are .btn-text links, and the current page carries aria-current', () => {
    renderApp('/lists')
    const bar = within(screen.getByRole('navigation', { name: 'Main' }))
    for (const name of ['History', 'Lists', 'About']) expect(bar.getByRole('link', { name })).toHaveClass('btn-text')
    expect(bar.getByRole('link', { name: 'Lists' })).toHaveAttribute('aria-current', 'page')
    expect(bar.getByRole('link', { name: 'History' })).not.toHaveAttribute('aria-current')
  })

  it.each(['.bar nav a.btn-text', '.menu-panel a.btn-text'])('%s rests in ink, fades to accent and never underlines', (sel) => {
    const rest = rule(sel)
    expect(rest).toMatch(/color:\s*var\(--ink\)/)
    expect(rest).toMatch(/text-decoration:\s*none/)
    expect(rest).toMatch(/transition:\s*color var\(--dur-popover\)/)
    const hover = rule(`${sel}:hover`)
    expect(hover).toMatch(/color:\s*var\(--accent\)/)
    expect(hover).toMatch(/text-decoration:\s*none/)
    const current = rule(`${sel}[aria-current='page']`)
    expect(current).toMatch(/color:\s*var\(--accent\)/)
    expect(current).not.toMatch(/border-bottom/)
    expect(`${rest}${hover}${current}`).not.toMatch(/underline|border-bottom/)
  })

  it('follow the same rules in the menu panel, stacked, with no axe violations', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/lists')
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const panel = screen.getByRole('dialog', { name: 'Menu' })
    for (const name of ['History', 'Lists', 'About']) expect(within(panel).getByRole('link', { name })).toHaveClass('btn-text')
    expect(within(panel).getByRole('link', { name: 'Lists' })).toHaveAttribute('aria-current', 'page')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('menu panel stacks its items and stays inside the viewport at any width (R43.3)', () => {
    const panel = rule('.tool-popover.menu-panel')
    expect(panel).toMatch(/left:\s*auto/)
    expect(panel).toMatch(/right:\s*0/)
    expect(panel).toMatch(/max-width:\s*calc\(100vw/)
    expect(rule('.menu-panel .menu-links')).toMatch(/flex-direction:\s*column/)
  })
})
