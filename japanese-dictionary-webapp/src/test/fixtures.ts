import type { SearchResponse } from '../api'

const emptyInput = { typed: '', inputType: 'english', normalized: '', alternativesTried: [], englishAlternative: null, deinflected: [] }

export function searchBody(overrides: Partial<SearchResponse> = {}): SearchResponse {
  return {
    content: [],
    page: { size: 20, number: 0, totalElements: 0, totalPages: 0 },
    input: emptyInput,
    ...overrides,
  }
}

export const taberuBody = searchBody({
  content: [
    {
      type: 'vocabulary',
      result: {
        entSeq: 1358280,
        common: true,
        kanji: ['食べる'],
        readings: ['たべる'],
        senses: [{ glosses: ['to eat'], partsOfSpeech: ['v1'], miscTags: [] }],
      },
    },
    {
      type: 'kanji',
      result: { character: '食', onyomi: ['ショク'], kunyomi: ['た.べる'], meanings: ['eat'], strokeCount: 9, grade: 2, joyo: true, frequency: 323 },
    },
  ],
  page: { size: 20, number: 0, totalElements: 2, totalPages: 1 },
  input: { typed: 'taberu', inputType: 'romaji', normalized: 'たべる', alternativesTried: [], englishAlternative: 'taberu', deinflected: [] },
})

export const tabenakattaEmpty = searchBody({
  input: {
    typed: 'tabenakatta',
    inputType: 'romaji',
    normalized: 'たべなかった',
    alternativesTried: [],
    englishAlternative: 'tabenakatta',
    deinflected: [{ form: '食べる', chain: ['negative', 'past'], wordClass: 'v1', matches: [] }],
  },
})
