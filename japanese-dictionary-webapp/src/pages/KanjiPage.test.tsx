import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { render, screen, within } from '@testing-library/react'
import { tabTo } from '../test/keyboard'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'

const neko = {
  character: '猫',
  codepoint: '732b',
  onyomi: ['ビョウ'],
  kunyomi: ['ねこ'],
  nanori: [],
  meanings: ['cat'],
  strokeCount: 3,
  grade: 8,
  joyo: true,
  oldJlpt: null,
  frequency: null,
  classicalRadical: 94,
  radicals: ['犬'],
  strokePaths: ['M1,1 L2,2', 'M3,3 L4,4', 'M5,5 L6,6'],
}

const word = (entSeq: number, kanji: string, reading: string, common: boolean) => ({
  entSeq,
  common,
  kanji: [kanji],
  readings: [reading],
  senses: [{ glosses: ['cat'] }],
})

let wordRequests: URL[] = []

beforeEach(() => {
  wordRequests = []
  server.use(
    http.get(`${API_BASE}/api/v1/kanji/%E7%8C%AB`, () => HttpResponse.json(neko)),
    http.get(`${API_BASE}/api/v1/vocabulary`, ({ request }) => {
      wordRequests.push(new URL(request.url))
      return HttpResponse.json({
        content: [word(1, '猫', 'ねこ', true), word(2, '猫タワー', 'ねこタワー', false)],
        page: { size: 20, number: 0, totalElements: 2, totalPages: 1 },
      })
    }),
  )
})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('kanji page', () => {
  it('loads directly from /kanji/:char and shows the kanji details', async () => {
    renderAt('/kanji/%E7%8C%AB')
    expect(await screen.findByRole('heading', { level: 2, name: '猫' })).toHaveAttribute('lang', 'ja')
    expect(screen.getByText('cat')).toBeInTheDocument()
  })

  it('draws the strokes in order', async () => {
    renderAt('/kanji/%E7%8C%AB')
    const figure = await screen.findByRole('img', { name: /stroke order/i })
    const paths = Array.from(figure.querySelectorAll('path'))
    expect(paths.map((p) => p.getAttribute('d'))).toEqual(neko.strokePaths)
    // each stroke starts after the ones before it: its index, times the --dur-stroke token, in the CSS
    expect(paths.map((p) => p.style.getPropertyValue('--stroke-index'))).toEqual(['0', '1', '2'])
    expect(paths.every((p) => p.style.animationDelay === '' && p.style.animationDuration === '')).toBe(true)
  })

  it('takes the stroke timing from the --dur-stroke token, which reduced motion zeroes (N4.6)', () => {
    const dir = dirname(fileURLToPath(import.meta.url))
    const css = readFileSync(`${dir}/KanjiPage.css`, 'utf8')
    const tokens = readFileSync(`${dir}/../tokens.css`, 'utf8')
    expect(css).toMatch(/animation-duration:\s*var\(--dur-stroke\)/)
    expect(css).toMatch(/animation-delay:\s*calc\(var\(--dur-stroke\)\s*\*\s*var\(--stroke-index\)\)/)
    expect(tokens).toMatch(/^\s*--dur-stroke:\s*600ms;/m)
    expect(tokens).toMatch(/prefers-reduced-motion: reduce\)[\s\S]*--dur-stroke:\s*0ms;/)
  })

  it("lists 猫 among the common words that use it, common first", async () => {
    renderAt('/kanji/%E7%8C%AB')
    const list = await screen.findByRole('list', { name: /common words/i })
    const items = within(list).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('猫')
    expect(items[0]).toHaveTextContent('ねこ')
    expect(items[1]).toHaveTextContent('猫タワー')
    expect(wordRequests[0].searchParams.get('containsKanji')).toBe('猫')
  })

  it('links each common word to its word page (R26.2)', async () => {
    renderAt('/kanji/%E7%8C%AB')
    const list = await screen.findByRole('list', { name: /common words/i })
    const link = within(list).getByRole('link', { name: '猫' })
    expect(link).toHaveAttribute('href', expect.stringMatching(/^\/word\/\d+$/))
  })

  it('shows a message when the kanji is unknown', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/kanji/:c`, () => HttpResponse.json({ status: 404 }, { status: 404 })),
    )
    renderAt('/kanji/x')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('has no axe violations and the page is reachable by keyboard', async () => {
    const { container } = renderAt('/kanji/%E7%8C%AB')
    await screen.findByRole('list', { name: /common words/i })
    expect(await axe(container)).toHaveNoViolations()
    await tabTo(userEvent.setup(), screen.getByRole('link', { name: /^home$/i }))
    expect(screen.getByRole('link', { name: /^home$/i })).toHaveFocus()
  })
})
