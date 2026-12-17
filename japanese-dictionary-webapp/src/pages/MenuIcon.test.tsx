import { readFileSync } from 'node:fs'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'

const layoutCss = readFileSync('src/pages/Layout.css', 'utf8')

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>
}

function renderApp(path = '/about') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Where />
      <App />
    </MemoryRouter>,
  )
}

const menuIcon = () => screen.getByRole('button', { name: 'Menu' })

describe('menu icon below 960 px (R43.3, D196, D198)', () => {
  it('is in the top bar, collapsed, and not on home', () => {
    const { unmount } = renderApp('/about')
    expect(menuIcon()).toHaveAttribute('aria-expanded', 'false')
    expect(menuIcon().querySelector('svg')).not.toBeNull()
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    unmount()
    renderApp('/')
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull()
  })

  it('opens a panel with the three links and the two toggles, and moves focus inside', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(menuIcon())
    expect(menuIcon()).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByRole('dialog', { name: 'Menu' })
    expect(within(panel).getByRole('link', { name: 'History' })).toHaveAttribute('href', '/history')
    expect(within(panel).getByRole('link', { name: 'Lists' })).toHaveAttribute('href', '/lists')
    expect(within(panel).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    expect(within(panel).getByRole('button', { name: 'Dark' })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Palette' })).toBeInTheDocument()
    expect(panel).toContainElement(document.activeElement as HTMLElement)
  })

  it('closes on Esc with focus back on the icon', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(menuIcon())
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    expect(menuIcon()).toHaveAttribute('aria-expanded', 'false')
    expect(menuIcon()).toHaveFocus()
  })

  it('closes on an outside click with focus back on the icon', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(menuIcon())
    await user.click(screen.getByRole('heading', { name: 'About' }))
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    await waitFor(() => expect(menuIcon()).toHaveFocus())
  })

  it('closes on choosing a link, which still navigates, with focus back on the icon', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(menuIcon())
    await user.click(within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'History' }))
    expect(screen.getByTestId('where')).toHaveTextContent('/history')
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    expect(menuIcon()).toHaveFocus()
  })

  it('closes the radical picker when it opens, and the reverse', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    expect(await screen.findByRole('dialog', { name: 'Pick radicals' })).toBeInTheDocument()
    await user.click(menuIcon())
    expect(screen.queryByRole('dialog', { name: 'Pick radicals' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    expect(menuIcon()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('dialog', { name: 'Pick radicals' })).toBeInTheDocument()
  })

  it('flips the theme from the panel toggles', async () => {
    const user = userEvent.setup()
    document.documentElement.removeAttribute('data-theme')
    renderApp()
    await user.click(menuIcon())
    await user.click(within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('button', { name: 'Dark' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument()
  })

  it('has no accessibility violations with the menu open', async () => {
    const user = userEvent.setup()
    const { container } = renderApp()
    await user.click(menuIcon())
    expect(await axe(container)).toHaveNoViolations()
  })

  it('hides the nav group and shows the icon below the 960 px breakpoint, and the reverse above it', () => {
    expect(layoutCss).toMatch(/@media \(max-width: 959px\)[^]*\.bar nav\s*\{\s*display: none/)
    expect(layoutCss).toMatch(/\.menu\s*\{\s*display: none/)
  })
})
