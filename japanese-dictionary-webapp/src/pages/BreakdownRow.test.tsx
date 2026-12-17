import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { parseRequests, server } from '../test/server'

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('breakdown row (R35.2, D165, D174)', () => {
  beforeEach(() => {
    parseRequests.length = 0
  })

  it('shows the words of 私は学生です with furigana under the input, and 学生 opens its word page', async () => {
    const user = userEvent.setup()
    server.use(
      http.get(`${API_BASE}/api/v1/vocabulary/1206900`, () =>
        HttpResponse.json({ entSeq: 1206900, common: true, kanji: ['学生'], readings: ['がくせい'], senses: [{ glosses: ['student'], partsOfSpeech: ['n'], miscTags: [] }] }),
      ),
    )
    renderApp('/search?q=%E7%A7%81%E3%81%AF%E5%AD%A6%E7%94%9F%E3%81%A7%E3%81%99')
    const row = await screen.findByRole('list', { name: 'Words in your search' })
    const items = within(row).getAllByRole('listitem')
    expect(items.map((li) => li.textContent?.replace(/[()]/g, ''))).toEqual(['私わたし', 'は', '学生がくせい', 'です'])
    expect(parseRequests).toEqual(['私は学生です'])
    const link = within(row).getByRole('link', { name: '学生' })
    expect(link).toHaveAttribute('href', '/word/1206900')
    expect(within(row).queryByRole('link', { name: 'は' })).not.toBeInTheDocument()
    await user.click(link)
    expect(await screen.findByText('student')).toBeInTheDocument()
  })

  it('lays the words out side by side as one sentence, via the breakdown class (R35.2)', async () => {
    renderApp('/search?q=%E7%A7%81%E3%81%AF%E5%AD%A6%E7%94%9F%E3%81%A7%E3%81%99')
    const row = await screen.findByRole('list', { name: 'Words in your search' })
    expect(row).toHaveClass('breakdown-row')
    expect(row).toHaveAttribute('lang', 'ja')
    expect(within(row).getAllByRole('listitem')).toHaveLength(4)
  })

  it('opens a word from the row with a breadcrumb that returns to the search (R37.5)', async () => {
    const user = userEvent.setup()
    server.use(
      http.get(`${API_BASE}/api/v1/vocabulary/1206900`, () =>
        HttpResponse.json({ entSeq: 1206900, common: true, kanji: ['学生'], readings: ['がくせい'], senses: [{ glosses: ['student'], partsOfSpeech: ['n'], miscTags: [] }] }),
      ),
    )
    const search = '/search?q=%E7%A7%81%E3%81%AF%E5%AD%A6%E7%94%9F%E3%81%A7%E3%81%99'
    renderApp(search)
    const row = await screen.findByRole('list', { name: 'Words in your search' })
    await user.click(within(row).getByRole('link', { name: '学生' }))
    await screen.findByText('student')
    const crumb = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(crumb).getByRole('link', { name: 'Search results' })).toHaveAttribute('href', search)
  })

  it('has no accessibility violations', async () => {
    const { container } = renderApp('/search?q=%E7%A7%81%E3%81%AF%E5%AD%A6%E7%94%9F%E3%81%A7%E3%81%99')
    await screen.findByRole('list', { name: 'Words in your search' })
    expect(await axe(container)).toHaveNoViolations()
  })

  it('shows no row for a single word, and the results still appear', async () => {
    renderApp('/search?q=%E9%A3%9F%E3%81%B9%E3%82%8B')
    expect(await screen.findByRole('heading', { name: 'Vocabulary' })).toBeInTheDocument()
    await vi.waitFor(() => expect(parseRequests).toEqual(['食べる']))
    expect(screen.queryByRole('list', { name: 'Words in your search' })).not.toBeInTheDocument()
  })

  it('makes no parse call for English or romaji input', async () => {
    renderApp('/search?q=taberu')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(parseRequests).toEqual([])
  })

  it('hides the row when the parse fails, and the results still appear', async () => {
    server.use(http.post(`${API_BASE}/api/v1/parse`, () => HttpResponse.json({ status: 500 }, { status: 500 })))
    renderApp('/search?q=%E9%A3%9F%E3%81%B9%E3%82%8B')
    expect(await screen.findByRole('heading', { name: 'Vocabulary' })).toBeInTheDocument()
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('list', { name: 'Words in your search' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not wait for a slow parse before showing results', async () => {
    server.use(http.post(`${API_BASE}/api/v1/parse`, () => new Promise(() => {})))
    renderApp('/search?q=%E9%A3%9F%E3%81%B9%E3%82%8B')
    expect(await screen.findByRole('heading', { name: 'Vocabulary' })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Words in your search' })).not.toBeInTheDocument()
  })
})
