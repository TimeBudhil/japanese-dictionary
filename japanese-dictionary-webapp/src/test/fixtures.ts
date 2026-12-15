import type { Sentence, VocabEntryDetail } from '../api'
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

/** Word detail as the services return it, with the furigana forms (task 18, R9.1). */
export const taberuWord: VocabEntryDetail = {
  entSeq: 1358280,
  common: true,
  kanji: ['食べる'],
  readings: ['たべる'],
  senses: [{ glosses: ['to eat'], partsOfSpeech: ['v1'], miscTags: [] }],
  furigana: [
    {
      writing: '食べる',
      reading: 'たべる',
      segments: [
        { text: '食', reading: 'た' },
        { text: 'べる', reading: null },
      ],
    },
  ],
}

/** A kana-only word: one form per reading whose single segment has no reading (D156). */
export const kanaOnlyWord: VocabEntryDetail = {
  entSeq: 1000010,
  common: true,
  kanji: [],
  readings: ['ええ'],
  senses: [{ glosses: ['yes'], partsOfSpeech: ['int'], miscTags: [] }],
  furigana: [{ writing: 'ええ', reading: 'ええ', segments: [{ text: 'ええ', reading: null }] }],
}

/** A word with nothing stored: furigana is an empty list. */
export const noFuriganaWord: VocabEntryDetail = {
  entSeq: 1000020,
  common: false,
  kanji: ['胡乱'],
  readings: ['うろん'],
  senses: [{ glosses: ['suspicious'], partsOfSpeech: ['adj-na'], miscTags: [] }],
  furigana: [],
}

/** Sentence detail with per-segment furigana (task 19, R9.2). */
export const sentence170682: Sentence = {
  id: 170682,
  japanese: '最近の猫はネズミを食べない。',
  english: "Modern cats don't eat rats.",
  segments: [
    { surface: '最近', dictionaryForm: '最近', reading: 'サイキン', entSeq: null, furigana: [] },
    { surface: 'の', dictionaryForm: 'の', reading: 'ノ', entSeq: null, furigana: [] },
    { surface: '猫', dictionaryForm: '猫', reading: 'ネコ', entSeq: 1467640, furigana: [{ text: '猫', reading: 'ねこ' }] },
    { surface: 'は', dictionaryForm: 'は', reading: 'ハ', entSeq: null, furigana: [] },
    { surface: 'ネズミ', dictionaryForm: 'ネズミ', reading: 'ネズミ', entSeq: null, furigana: [] },
    { surface: 'を', dictionaryForm: 'を', reading: 'ヲ', entSeq: null, furigana: [] },
    {
      surface: '食べない',
      dictionaryForm: '食べる',
      reading: 'タベナイ',
      entSeq: 1358280,
      furigana: [
        { text: '食', reading: 'た' },
        { text: 'べる', reading: null },
      ],
    },
  ],
}
