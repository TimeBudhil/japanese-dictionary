import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { App } from './App'
import { API_BASE } from './config'
import { server } from './test/server'

// N4.1: Japanese text is marked lang="ja", on every page.
const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

/** Text nodes holding Japanese characters that are not inside an element with lang="ja". */
function unmarkedJapanese(root: HTMLElement): string[] {
  const found: string[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? ''
    if (JAPANESE.test(text) && !node.parentElement?.closest('[lang="ja"]')) found.push(text.trim())
  }
  return found
}

const neko = {
  character: '猫', codepoint: '732b', onyomi: ['ビョウ'], kunyomi: ['ねこ'], nanori: [], meanings: ['cat'],
  strokeCount: 3, grade: 8, joyo: true, oldJlpt: null, frequency: null, classicalRadical: 94, radicals: ['犬'],
  strokePaths: ['M1,1 L2,2'],
}
const taberu = {
  entSeq: 1358280, common: true, kanji: ['食べる'], readings: ['たべる'],
  senses: [{ glosses: ['to eat'], partsOfSpeech: ['v1'], miscTags: [] }],
}
const tanaka = { entSeq: 5000000, kanji: ['田中'], readings: ['たなか'], nameTypes: ['family or surname'], translations: ['Tanaka'] }
const sentence = { id: 170682, japanese: '最近の猫はネズミを食べない。', english: "Modern cats don't eat rats." }

beforeEach(() => {
  server.use(
    http.get(`${API_BASE}/api/v1/kanji/%E7%8C%AB`, () => HttpResponse.json(neko)),
    http.get(`${API_BASE}/api/v1/names/5000000`, () => HttpResponse.json(tanaka)),
    http.get(`${API_BASE}/api/v1/sentences`, () =>
      HttpResponse.json({ content: [sentence], page: { size: 20, number: 0, totalElements: 1, totalPages: 1 } }),
    ),
    http.get(`${API_BASE}/api/v1/vocabulary`, () =>
      HttpResponse.json({ content: [taberu], page: { size: 20, number: 0, totalElements: 1, totalPages: 1 } }),
    ),
  )
})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('Japanese text is marked lang="ja" (N4.1)', () => {
  it('on the home page: search results and the word of the day', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/')
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    await screen.findAllByRole('link', { name: '食べる' })
    expect(unmarkedJapanese(container)).toEqual([])
  })

  it('on the word page', async () => {
    const { container } = renderAt('/word/1358280')
    await screen.findByRole('heading', { level: 2, name: /食.*べる/ })
    await screen.findByText(sentence.english)
    expect(unmarkedJapanese(container)).toEqual([])
  })

  it('on the kanji page', async () => {
    const { container } = renderAt('/kanji/' + encodeURIComponent('猫'))
    await screen.findByRole('heading', { level: 2 })
    await screen.findAllByText('ねこ')
    expect(unmarkedJapanese(container)).toEqual([])
  })

  it('on the name page', async () => {
    const { container } = renderAt('/name/5000000')
    await screen.findByRole('heading', { level: 2, name: '田中' })
    expect(unmarkedJapanese(container)).toEqual([])
  })

  it('on the sentence page', async () => {
    const { container } = renderAt('/sentence/170682')
    await screen.findByText("Modern cats don't eat rats.")
    expect(unmarkedJapanese(container)).toEqual([])
  })
})
