import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from './App'
import { http, HttpResponse, delay } from 'msw'
import { API_BASE } from './config'
import { searchBody, tabenakattaEmpty } from './test/fixtures'
import { searchRequests, server } from './test/server'

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('search page', () => {
  beforeEach(() => {
    searchRequests.length = 0
  })

  it('sends nothing while typing, and one request to the API base on Enter', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu')
    expect(searchRequests).toHaveLength(0)

    await user.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { name: 'Vocabulary' })).toBeInTheDocument()
    expect(searchRequests).toHaveLength(1)
    expect(searchRequests[0].origin).toBe('http://localhost:8080')
    expect(searchRequests[0].searchParams.get('q')).toBe('taberu')
  })

  it('shows 食べる first, grouped by type, on Enter for taberu', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    const groups = screen.getAllByRole('heading', { level: 2 }).filter((h) => h.textContent !== 'Word of the day')
    expect(groups.map((g) => g.textContent)).toEqual(['Vocabulary', 'Kanji'])
    const items = screen.getAllByRole('listitem')
    expect(within(items[0]).getByRole('link', { name: '食べる' })).toHaveAttribute('lang', 'ja')
  })

  it('links each result to its detail page', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    const items = screen.getAllByRole('listitem')
    expect(within(items[0]).getByRole('link', { name: '食べる' })).toHaveAttribute('href', '/word/1358280')
    const kanjiItem = screen.getAllByRole('listitem').find((li) => li.textContent?.startsWith('食 '))
    expect(within(kanjiItem!).getByRole('link', { name: '食' })).toHaveAttribute('href', `/kanji/${encodeURIComponent('食')}`)
  })

  it('shows an error message on a 500, not a blank page', async () => {
    server.use(http.get(`${API_BASE}/api/v1/search`, () => new HttpResponse(null, { status: 500 })))
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
  })

  it('shows a loading indicator when the response takes over 1 s', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/search`, async () => {
        await delay(1500)
        return HttpResponse.json(searchBody())
      }),
    )
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    expect(screen.queryByText('Searching…')).not.toBeInTheDocument()
    expect(await screen.findByText('Searching…', {}, { timeout: 1400 })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Searching…')).not.toBeInTheDocument(), { timeout: 2000 })
  })

  it('explains how an empty tabenakatta search was read', async () => {
    server.use(http.get(`${API_BASE}/api/v1/search`, () => HttpResponse.json(tabenakattaEmpty)))
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'tabenakatta{Enter}')
    expect(await screen.findByText(/No results/)).toBeInTheDocument()
    expect(screen.getByText('searched 食べる (negative + past) from たべなかった')).toBeInTheDocument()
  })

  it('pages the results with next and previous', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
        const url = new URL(request.url)
        searchRequests.push(url)
        const page = Number(url.searchParams.get('page') ?? 0)
        return HttpResponse.json({
          ...searchBody(),
          content: [{ type: 'names', result: { entSeq: page + 1, kanji: ['田中'], readings: ['たなか'], nameTypes: ['surname'], translations: [] } }],
          page: { size: 1, number: page, totalElements: 2, totalPages: 2 },
        })
      }),
    )
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), '田中{Enter}')
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument()
    expect(searchRequests.at(-1)?.searchParams.get('page')).toBe('1')
    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument()
  })

  it('works by keyboard alone: tab to the button and press Enter', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.tab() // the seal comes first
    await user.tab()
    expect(screen.getByRole('searchbox')).toHaveFocus()
    await user.keyboard('taberu')
    await user.tab() // the three tool icons come before the search button
    await user.tab()
    await user.tab()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { name: 'Vocabulary' })).toBeInTheDocument()
  })

  it('has no accessibility violations with results shown', async () => {
    const user = userEvent.setup()
    const { container } = renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderApp()
    expect(await axe(container)).toHaveNoViolations()
  })
})
