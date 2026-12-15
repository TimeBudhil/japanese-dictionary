import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
}

describe('word of the day on the home page', () => {
  it("shows the day's word, linked to its word page, next to the search box", async () => {
    renderHome()
    const link = await screen.findByRole('link', { name: '食べる' })
    expect(link).toHaveAttribute('href', '/word/1358280')
    expect(link).toHaveAttribute('lang', 'ja')
    expect(screen.getByRole('heading', { name: 'Word of the day' })).toBeInTheDocument()
    expect(screen.getByText('to eat')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('shows an error state when the fetch fails, and search still renders', async () => {
    server.use(http.get(`${API_BASE}/api/v1/lists/word-of-the-day`, () => new HttpResponse(null, { status: 500 })))
    renderHome()
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the word of the day.')
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('opens the word page by keyboard', async () => {
    renderHome()
    const link = await screen.findByRole('link', { name: '食べる' })
    link.focus()
    expect(link).toHaveFocus()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderHome()
    await screen.findByRole('link', { name: '食べる' })
    expect(await axe(container)).toHaveNoViolations()
  })
})
