import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { knownWord, searchBody, taberuBody } from '../test/fixtures'
import { server } from '../test/server'

const body = searchBody({
  ...taberuBody,
  content: [
    {
      type: 'vocabulary',
      result: {
        entSeq: 1358280,
        common: true,
        kanji: ['食べる'],
        readings: ['たべる'],
        senses: [
          { glosses: ['to eat'], partsOfSpeech: ['v1', 'vt'], miscTags: [] },
          { glosses: ['to live on'], partsOfSpeech: ['v1'], miscTags: [] },
        ],
      },
    },
    { type: 'names', result: { entSeq: 5000000, kanji: ['田中'], readings: ['たなか'], nameTypes: ['surname'], translations: ['Tanaka'] } },
    ...taberuBody.content.filter((h) => h.type === 'kanji'),
  ],
})

function renderResults() {
  server.use(http.get(`${API_BASE}/api/v1/search`, () => HttpResponse.json(body)))
  return render(
    <MemoryRouter initialEntries={['/search?q=taberu']}>
      <App />
    </MemoryRouter>,
  )
}

describe('results as two-column rows (R37.4)', () => {
  it('shows 食べる with furigana and numbered senses under part-of-speech labels', async () => {
    renderResults()
    const row = (await screen.findByRole('link', { name: '食べる' })).closest('li')!
    expect(await within(row).findByText('た', { selector: 'rt' })).toBeInTheDocument()
    const senses = within(row).getAllByRole('listitem')
    expect(senses).toHaveLength(2)
    expect(within(row).getByRole('list')).toHaveProperty('tagName', 'OL')
    expect(senses[0]).toHaveTextContent('to eat')
    expect(senses[0]).toHaveTextContent('v1, vt')
    expect(senses[1]).toHaveTextContent('to live on')
  })

  it('puts kanji hits in a side column and keeps name hits in their own rows', async () => {
    renderResults()
    await screen.findByRole('link', { name: '食べる' })
    const side = screen.getByRole('complementary', { name: 'Kanji' })
    expect(within(side).getByRole('link', { name: '食' })).toHaveAttribute('href', `/kanji/${encodeURIComponent('食')}`)
    const main = screen.getByRole('main')
    const names = within(main).getByRole('heading', { name: 'Names' }).parentElement!
    expect(within(names).getByRole('link', { name: '田中' })).toHaveAttribute('href', '/name/5000000')
    expect(within(side).queryByRole('link', { name: '田中' })).toBeNull()
  })

  it('has furigana on by default and the toggle hides it', async () => {
    const user = userEvent.setup()
    renderResults()
    const row = (await screen.findByRole('link', { name: '食べる' })).closest('li')!
    await within(row).findByText('た', { selector: 'rt' })
    const toggle = screen.getByRole('button', { name: 'Furigana' })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await user.click(toggle)
    expect(within(row).queryByText('た', { selector: 'rt' })).toBeNull()
    expect(screen.getByRole('link', { name: '食べる' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const { container } = renderResults()
    const row = (await screen.findByRole('link', { name: '食べる' })).closest('li')!
    await within(row).findByText('た', { selector: 'rt' })
    expect(await axe(container)).toHaveNoViolations()
  })

  it('fetches the furigana of a whole results page with one batch call (D177)', async () => {
    const nums = Array.from({ length: 20 }, (_, i) => i + 1)
    const many = searchBody({
      ...taberuBody,
      content: nums.map((n) => ({ type: 'vocabulary' as const, result: knownWord(n) })),
    })
    const requests: URL[] = []
    server.use(
      http.get(`${API_BASE}/api/v1/search`, () => HttpResponse.json(many)),
      http.get(`${API_BASE}/api/v1/vocabulary`, ({ request }) => {
        const url = new URL(request.url)
        requests.push(url)
        const ids = url.searchParams.get('ids')?.split(',') ?? []
        return HttpResponse.json(ids.map((id) => knownWord(Number(id) - 2_000_000)))
      }),
      http.get(`${API_BASE}/api/v1/vocabulary/:id`, ({ request }) => {
        requests.push(new URL(request.url))
        return HttpResponse.json({ status: 500 }, { status: 500 })
      }),
    )
    render(
      <MemoryRouter initialEntries={['/search?q=taberu']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByRole('link', { name: '単語20' })
    await waitFor(() => expect(requests).not.toHaveLength(0))
    expect(requests.map((u) => u.pathname + (u.searchParams.has('ids') ? '?ids' : ''))).toEqual(['/api/v1/vocabulary?ids'])
  })
})
