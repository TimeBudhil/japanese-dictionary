import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { API_BASE } from '../config'
import { searchBody, shokuKanji, taberuBody } from '../test/fixtures'
import { server } from '../test/server'

// vitest does not load stylesheets, so the real ones are put on the page and read back through
// getComputedStyle, which keeps `var(--x)` as written. Each preset is then checked in tokens.css.
const dir = dirname(fileURLToPath(import.meta.url))
const read = (file: string) => readFileSync(`${dir}/${file}`, 'utf8')
const tokens = read('../tokens.css')

beforeEach(() => {
  const style = document.createElement('style')
  style.id = 'test-css'
  style.textContent = ['Layout.css', 'Results.css', 'ReadingColumn.css', 'KanjiPage.css'].map(read).join('\n')
  document.head.append(style)
})
afterEach(() => {
  document.getElementById('test-css')?.remove()
  document.documentElement.removeAttribute('data-palette')
})

const colour = (el: HTMLElement) => getComputedStyle(el).color

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const resultsBody = searchBody({
  ...taberuBody,
  content: [
    {
      type: 'vocabulary',
      result: {
        entSeq: 1358280,
        common: true,
        kanji: ['食べる'],
        readings: ['たべる'],
        senses: [{ glosses: ['to eat'], partsOfSpeech: ['v1', 'vt'], miscTags: [] }],
      },
    },
    ...taberuBody.content.filter((h) => h.type === 'kanji'),
  ],
})

describe('tags and part-of-speech labels in --tag (R41.3)', () => {
  it("食べる's row shows a common tag and its POS labels in --tag", async () => {
    server.use(http.get(`${API_BASE}/api/v1/search`, () => HttpResponse.json(resultsBody)))
    renderAt('/search?q=taberu')
    const row = (await screen.findByRole('link', { name: '食べる' })).closest('li')!
    const tag = within(row).getByText('common')
    expect(colour(tag)).toBe('var(--tag)')
    expect(colour(within(row).getByText('v1, vt'))).toBe('var(--tag)')
  })

  it('shows no common tag on a word that is not common', async () => {
    const body = structuredClone(resultsBody)
    ;(body.content[0] as { result: { common: boolean } }).result.common = false
    server.use(http.get(`${API_BASE}/api/v1/search`, () => HttpResponse.json(body)))
    renderAt('/search?q=taberu')
    const row = (await screen.findByRole('link', { name: '食べる' })).closest('li')!
    expect(within(row).queryByText('common')).toBeNull()
  })
})

describe('crimson kanji (R41.5)', () => {
  it.each(['crimson', 'burgundy'])('colours the side column, kanji page and word and name pages with --accent in %s', async (preset) => {
    document.documentElement.setAttribute('data-palette', preset)
    // the preset decides what --accent is; the kanji only ever read --accent
    expect(tokens).toMatch(/--accent:\s*#c8203c/)
    expect(tokens).toMatch(/:root\[data-palette="burgundy"\]\s*\{\s*--accent:\s*#a3182f/)

    server.use(
      http.get(`${API_BASE}/api/v1/search`, () => HttpResponse.json(resultsBody)),
      http.get(`${API_BASE}/api/v1/kanji/${encodeURIComponent('食')}`, () => HttpResponse.json(shokuKanji)),
      http.get(`${API_BASE}/api/v1/names/5000000`, () =>
        HttpResponse.json({ entSeq: 5000000, kanji: ['田中'], readings: ['たなか'], nameTypes: ['surname'], translations: ['Tanaka'] }),
      ),
    )

    const results = renderAt('/search?q=taberu')
    const side = await screen.findByRole('complementary', { name: 'Kanji' })
    expect(colour(within(side).getByRole('link', { name: '食' }))).toBe('var(--accent)')
    results.unmount()

    const kanjiPage = renderAt(`/kanji/${encodeURIComponent('食')}`)
    expect(colour(await screen.findByRole('heading', { level: 2, name: '食' }))).toBe('var(--accent)')
    kanjiPage.unmount()

    const word = renderAt('/word/1358280')
    const wordKanji = await screen.findAllByRole('link', { name: '食' })
    expect(colour(wordKanji[0])).toBe('var(--accent)')
    word.unmount()

    renderAt('/name/5000000')
    expect(colour(await screen.findByRole('link', { name: '田' }))).toBe('var(--accent)')
  })
})
