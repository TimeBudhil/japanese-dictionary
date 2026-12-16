import { render, screen } from '@testing-library/react'
import { tabTo } from '../test/keyboard'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'

const nihongo = {
  entSeq: 1464530,
  common: true,
  kanji: ['日本語'],
  readings: ['にほんご'],
  senses: [{ glosses: ['Japanese (language)'], partsOfSpeech: ['n'], miscTags: [] }],
}

const kanjiHref = (ch: string) => `/kanji/${encodeURIComponent(ch)}`

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  server.use(
    http.get(`${API_BASE}/api/v1/vocabulary/1464530`, () => HttpResponse.json(nihongo)),
    http.get(`${API_BASE}/api/v1/vocabulary/1`, () =>
      HttpResponse.json({ status: 404, title: 'Not Found' }, { status: 404 }),
    ),
  )
})

describe('word page', () => {
  it('loads directly from its URL', async () => {
    renderAt('/word/1464530')
    expect(await screen.findByRole('heading', { level: 2, name: '日本語' })).toBeInTheDocument()
    expect(screen.getByText('にほんご')).toBeInTheDocument()
    expect(screen.getByText('Japanese (language)')).toBeInTheDocument()
  })

  it('links 日, 本 and 語 to their kanji pages', async () => {
    renderAt('/word/1464530')
    await screen.findByRole('heading', { level: 2, name: '日本語' })
    for (const ch of ['日', '本', '語']) {
      expect(screen.getByRole('link', { name: ch })).toHaveAttribute('href', kanjiHref(ch))
    }
  })

  it('links only the kanji of a mixed writing, not kana', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/vocabulary/2`, () =>
        HttpResponse.json({ ...nihongo, entSeq: 2, kanji: ['食べる'], readings: ['たべる'] }),
      ),
    )
    renderAt('/word/2')
    await screen.findByRole('heading', { level: 2 })
    expect(screen.getAllByRole('link').filter((l) => l.getAttribute('href')?.startsWith('/kanji/'))).toHaveLength(1)
    expect(screen.getByRole('link', { name: '食' })).toHaveAttribute('href', kanjiHref('食'))
  })

  it('shows an error message for an unknown word', async () => {
    renderAt('/word/1')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('has no accessibility violations, marks Japanese text, and works by keyboard', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/word/1464530')
    await screen.findByRole('heading', { level: 2, name: '日本語' })
    expect(await axe(container)).toHaveNoViolations()
    expect(screen.getByRole('heading', { level: 2, name: '日本語' })).toHaveAttribute('lang', 'ja')

    await tabTo(user, screen.getByRole('button', { name: 'Furigana' }))
    expect(screen.getByRole('button', { name: 'Furigana' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '日' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '本' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '語' })).toHaveFocus()
  })

  describe('example sentences', () => {
    const taberu = { ...nihongo, entSeq: 1358280, kanji: ['食べる'], readings: ['たべる'] }
    const page = (content: unknown[]) => ({
      content,
      page: { size: 20, number: 0, totalElements: content.length, totalPages: content.length ? 1 : 0 },
    })

    it('lists the sentences that contain the word, each linking to its sentence page', async () => {
      const requested: URL[] = []
      server.use(
        http.get(`${API_BASE}/api/v1/vocabulary/1358280`, () => HttpResponse.json(taberu)),
        http.get(`${API_BASE}/api/v1/sentences`, ({ request }) => {
          requested.push(new URL(request.url))
          return HttpResponse.json(
            page([{ id: 170682, japanese: '最近の猫はネズミを食べない。', english: "Modern cats don't eat rats." }]),
          )
        }),
      )
      renderAt('/word/1358280')
      const link = await screen.findByRole('link', { name: '最近の猫はネズミを食べない。' })
      expect(link).toHaveAttribute('href', '/sentence/170682')
      expect(link).toHaveAttribute('lang', 'ja')
      expect(screen.getByText("Modern cats don't eat rats.")).toBeInTheDocument()
      expect(requested[0].searchParams.get('word')).toBe('食べる')
    })

    it('shows an empty state for a word with no sentences', async () => {
      server.use(http.get(`${API_BASE}/api/v1/sentences`, () => HttpResponse.json(page([]))))
      renderAt('/word/1464530')
      expect(await screen.findByText('No example sentences for this word.')).toBeInTheDocument()
    })

    it('falls back to the reading when the writing has no sentences', async () => {
      server.use(
        http.get(`${API_BASE}/api/v1/vocabulary/1358280`, () => HttpResponse.json(taberu)),
        http.get(`${API_BASE}/api/v1/sentences`, ({ request }) =>
          HttpResponse.json(
            new URL(request.url).searchParams.get('word') === 'たべる'
              ? page([{ id: 5, japanese: 'たべる文。', english: null }])
              : page([]),
          ),
        ),
      )
      renderAt('/word/1358280')
      expect(await screen.findByRole('link', { name: 'たべる文。' })).toHaveAttribute('href', '/sentence/5')
    })

    it('shows an error message when the sentences fail to load', async () => {
      server.use(http.get(`${API_BASE}/api/v1/sentences`, () => new HttpResponse(null, { status: 500 })))
      renderAt('/word/1464530')
      expect(await screen.findByText('Could not load example sentences.')).toBeInTheDocument()
    })
  })
})
