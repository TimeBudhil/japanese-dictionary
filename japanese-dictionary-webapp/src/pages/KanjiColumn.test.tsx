import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { taberuBody } from '../test/fixtures'
import { searchRequests, server } from '../test/server'

const kanjiHit = (i: number) => ({
  type: 'kanji' as const,
  result: { character: String.fromCodePoint(0x4e00 + i), onyomi: [], kunyomi: [], meanings: [`meaning ${i}`], strokeCount: 3, grade: 1, joyo: true, frequency: null },
})
const vocabHit = (i: number) => ({
  type: 'vocabulary' as const,
  result: { entSeq: 2000 + i, common: true, kanji: [], readings: [`afu${i}`], senses: [{ glosses: [`word ${i}`], partsOfSpeech: [], miscTags: [] }] },
})

/** "af"-like data: 25 kanji and 29 words; a mixed ranking would put 20 kanji before the words. */
function afHandler() {
  return http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
    searchRequests.push(new URL(request.url))
    const u = new URL(request.url)
    const types = u.searchParams.getAll('types')
    const page = Number(u.searchParams.get('page') ?? 0)
    const input = { ...taberuBody.input, typed: 'af' }
    if (types.length === 1 && types[0] === 'kanji') {
      const all = Array.from({ length: 25 }, (_, i) => kanjiHit(i))
      const content = all.slice(page * 20, page * 20 + 20)
      return HttpResponse.json({ content, page: { size: 20, number: page, totalElements: 25, totalPages: 2 }, input })
    }
    const all = Array.from({ length: 29 }, (_, i) => vocabHit(i))
    const content = all.slice(page * 20, page * 20 + 20)
    return HttpResponse.json({ content, page: { size: 20, number: page, totalElements: 29, totalPages: 2 }, input })
  })
}

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  )
}

describe('kanji column on its own request (R44.4, D210)', () => {
  beforeEach(() => {
    searchRequests.length = 0
    server.use(afHandler())
  })

  it('shows vocabulary on page 1 beside the first 20 kanji', async () => {
    renderAt('/search?q=af')
    expect(await screen.findByText('word 0')).toBeInTheDocument()
    const kanji = await screen.findByRole('complementary')
    expect(await within(kanji).findAllByRole('link', { name: /^[一-专]$/ })).toHaveLength(20)
    const types = searchRequests.map((u) => u.searchParams.getAll('types').join(','))
    expect(types).toContain('kanji')
    expect(types).toContain('vocabulary')
  })

  it('keeps the same kanji column, without a new kanji request, on page 2', async () => {
    const user = userEvent.setup()
    renderAt('/search?q=af')
    await screen.findByText('word 0')
    await within(await screen.findByRole('complementary')).findAllByRole('link')
    const kanjiRequests = () => searchRequests.filter((u) => u.searchParams.get('types') === 'kanji').length
    const before = kanjiRequests()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('word 20')).toBeInTheDocument()
    expect(within(screen.getByRole('complementary')).getAllByRole('link')).toHaveLength(21)
    expect(kanjiRequests()).toBe(before)
  })

  it('links "more kanji" to the kanji-only search for the same query', async () => {
    renderAt('/search?q=af')
    const kanji = await screen.findByRole('complementary')
    const more = await within(kanji).findByRole('link', { name: 'More kanji' })
    expect(more).toHaveAttribute('href', '/search?q=af&types=kanji')
  })

  it('with only Kanji selected, pages the kanji in the main column and makes no side column', async () => {
    const user = userEvent.setup()
    renderAt('/search?q=af&types=kanji')
    const main = await screen.findByRole('heading', { name: 'Kanji' })
    expect(main).toBeInTheDocument()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument()
    expect(searchRequests.every((u) => u.searchParams.getAll('types').join() === 'kanji')).toBe(true)
  })

  it('searches the selected types other than kanji in the main column', async () => {
    renderAt('/search?q=af&types=names&types=kanji')
    await screen.findByRole('complementary')
    const types = searchRequests.map((u) => u.searchParams.getAll('types').join(','))
    expect(types.sort()).toEqual(['kanji', 'names'])
  })

  it('asks for no kanji when kanji is not selected', async () => {
    renderAt('/search?q=af&types=names')
    await screen.findByText('Page 1 of 2')
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(searchRequests.map((u) => u.searchParams.getAll('types').join(','))).toEqual(['names'])
  })

  it('styles the pager buttons with .btn and has no accessibility violations', async () => {
    const { container } = renderAt('/search?q=af')
    await screen.findByText('word 0')
    await screen.findByRole('complementary')
    for (const name of ['Previous', 'Next']) expect(screen.getByRole('button', { name })).toHaveClass('btn')
    expect(await axe(container)).toHaveNoViolations()
  })
})
