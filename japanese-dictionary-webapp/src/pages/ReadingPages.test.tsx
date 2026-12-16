import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'

const neko = {
  character: '猫',
  onyomi: ['ビョウ'],
  kunyomi: ['ねこ'],
  meanings: ['cat'],
  strokeCount: 3,
  grade: 8,
  strokePaths: ['M1,1 L2,2', 'M3,3 L4,4', 'M5,5 L6,6'],
}
const tanaka = { entSeq: 5000000, kanji: ['田中'], readings: ['たなか'], nameTypes: ['surname'], translations: ['Tanaka'] }
const RESULTS = '/search?q=taberu&types=vocabulary'

beforeEach(() => {
  server.use(
    http.get(`${API_BASE}/api/v1/kanji/%E7%8C%AB`, () => HttpResponse.json(neko)),
    http.get(`${API_BASE}/api/v1/vocabulary`, () =>
      HttpResponse.json({ content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }),
    ),
    http.get(`${API_BASE}/api/v1/sentences`, () =>
      HttpResponse.json({ content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }),
    ),
    http.get(`${API_BASE}/api/v1/names/5000000`, () => HttpResponse.json(tanaka)),
  )
})

const pages = [
  { name: 'word', path: '/word/1358280', ready: () => screen.findByRole('heading', { level: 2, name: '食べる' }) },
  { name: 'kanji', path: '/kanji/%E7%8C%AB', ready: () => screen.findByRole('heading', { level: 2, name: '猫' }) },
  { name: 'name', path: '/name/5000000', ready: () => screen.findByRole('heading', { level: 2, name: '田中' }) },
  { name: 'sentence', path: '/sentence/170682', ready: () => screen.findByText('最近の猫はネズミを食べない。') },
]

function renderAt(path: string, from?: string) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: path, state: from ? { from } : null }]}>
      <App />
    </MemoryRouter>,
  )
}

describe.each(pages)('$name page reading layout', ({ path, ready }) => {
  it('has a breadcrumb that links back to the search it came from', async () => {
    renderAt(path, RESULTS)
    await ready()
    const crumb = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(crumb).getByRole('link', { name: 'Search results' })).toHaveAttribute('href', RESULTS)
  })

  it('has a breadcrumb home when it was opened directly', async () => {
    renderAt(path)
    await ready()
    const crumb = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(crumb).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
  })

  it('has no axe violations', async () => {
    const { container } = renderAt(path, RESULTS)
    await ready()
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('breadcrumb round trip', () => {
  it('returns from a word page to the same search with the query intact', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={[RESULTS]}>
        <App />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('link', { name: '食べる' }))
    await screen.findByRole('heading', { level: 2, name: '食べる' })
    await user.click(screen.getByRole('link', { name: 'Search results' }))
    expect(await screen.findByRole('heading', { name: 'Vocabulary' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('taberu')
  })

  it('returns from a kanji page opened from the results', async () => {
    server.use(http.get(`${API_BASE}/api/v1/kanji/%E9%A3%9F`, () => HttpResponse.json({ ...neko, character: '食' })))
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/search?q=taberu']}>
        <App />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('link', { name: '食' }))
    await user.click(await screen.findByRole('link', { name: 'Search results' }))
    expect(screen.getByRole('searchbox')).toHaveValue('taberu')
  })
})

describe('kanji page table', () => {
  it('puts the character beside a label and value table', async () => {
    renderAt('/kanji/%E7%8C%AB')
    await screen.findByRole('heading', { level: 2, name: '猫' })
    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')
    const cells = rows.map((r) => [within(r).getByRole('rowheader').textContent, within(r).getByRole('cell').textContent])
    expect(cells).toEqual([
      ['Meanings', 'cat'],
      ['On', 'ビョウ'],
      ['Kun', 'ねこ'],
      ['Strokes', '3'],
      ['Grade', '8'],
    ])
  })
})
