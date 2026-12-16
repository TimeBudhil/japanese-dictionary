import type { KanjiDetail, NameDetail, ParsedWord, Sentence, SentenceSummary, VocabEntryDetail } from '../api'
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

const japaneseInput = (typed: string) => ({ typed, inputType: 'japanese', normalized: typed, alternativesTried: [], englishAlternative: null, deinflected: [] })

/** A Japanese search response with no hits: the breakdown row does not depend on the hits. */
export const japaneseBody = (typed: string) => searchBody({ input: japaneseInput(typed) })

/** Japanese search response with one hit, so a test can see results next to the row. */
export const japaneseTaberuBody = searchBody({ ...taberuBody, input: japaneseInput('食べる') })

/** `POST /api/v1/parse` for 私は学生です: 学生 carries an entry id, the particles do not (R35.1). */
export const parseWatashiWaGakusei: ParsedWord[] = [
  { surface: '私', dictionaryForm: '私', reading: 'ワタシ', entSeq: 1311110, furigana: [{ text: '私', reading: 'わたし' }] },
  { surface: 'は', dictionaryForm: 'は', reading: 'ハ', entSeq: null, furigana: [] },
  { surface: '学生', dictionaryForm: '学生', reading: 'ガクセイ', entSeq: 1206900, furigana: [{ text: '学生', reading: 'がくせい' }] },
  { surface: 'です', dictionaryForm: 'です', reading: 'デス', entSeq: null, furigana: [] },
]

export const parseTaberu: ParsedWord[] = [
  { surface: '食べる', dictionaryForm: '食べる', reading: 'タベル', entSeq: 1358280, furigana: [{ text: '食', reading: 'た' }, { text: 'べる', reading: null }] },
]

/** A retired word: the batch read returns it unchanged (D76). */
export const retiredWord: VocabEntryDetail = {
  entSeq: 1000040,
  common: false,
  kanji: ['廃語'],
  readings: ['はいご'],
  senses: [{ glosses: ['obsolete word'], partsOfSpeech: ['n'], miscTags: ['obs'] }],
  furigana: [],
}

export const nekoKanji: KanjiDetail = {
  character: '猫',
  meanings: ['cat'],
  onyomi: ['ビョウ'],
  kunyomi: ['ねこ'],
  strokePaths: [],
}

export const shokuKanji: KanjiDetail = {
  character: '食',
  meanings: ['eat', 'food'],
  onyomi: ['ショク', 'ジキ'],
  kunyomi: ['く.う', 'た.べる'],
  strokePaths: [],
}

export const sakuraName: NameDetail = {
  entSeq: 5002725,
  kanji: [],
  readings: ['さくら'],
  nameTypes: ['female given name or forename'],
  translations: ['Sakura'],
}

export const tanakaName: NameDetail = {
  entSeq: 5543705,
  kanji: ['田中'],
  readings: ['たなか'],
  nameTypes: ['family or surname', 'place name'],
  translations: ['Tanaka'],
}

export const sentence193344: SentenceSummary = { id: 193344, japanese: 'もっと果物を食べるべきです。', english: 'You should eat more fruit.' }
export const sentence170682Summary: SentenceSummary = { id: 170682, japanese: '最近の猫はネズミを食べない。', english: "Modern cats don't eat rats." }

export const premadeCatalogue = [
  { slug: 'common-words', title: 'Common words', kind: 'WORDS' },
  { slug: 'pos-noun', title: 'Nouns', kind: 'WORDS' },
  { slug: 'jlpt-n5', title: 'JLPT N5 words', kind: 'WORDS' },
  { slug: 'jlpt-n4', title: 'JLPT N4 words', kind: 'WORDS' },
  { slug: 'joyo-grade-1', title: 'Jōyō kanji, grade 1', kind: 'KANJI' },
  { slug: 'old-jlpt-4', title: 'Old JLPT level 4 kanji', kind: 'KANJI' },
]

const listPage = (content: unknown[], number: number) => ({
  content,
  page: { size: 20, number, totalElements: 21, totalPages: 2 },
})

/** jlpt-n5 over two pages: 食べる then 飲む (D160 VocabCandidate shape). */
export const jlptN5Pages = [
  listPage([{ entSeq: 1358280, tier: 'EXACT', common: true }], 0),
  listPage([{ entSeq: 1000030, tier: 'EXACT', common: true }], 1),
]

export const nomuWord: VocabEntryDetail = {
  entSeq: 1000030,
  common: true,
  kanji: ['飲む'],
  readings: ['のむ'],
  senses: [{ glosses: ['to drink'], partsOfSpeech: ['v5m'], miscTags: [] }],
}

export const joyoGrade1Page = listPage(
  [{ character: '一', onyomi: ['イチ'], kunyomi: ['ひと.つ'], meanings: ['one'], strokeCount: 1, grade: 1, joyo: true, frequency: 2 }],
  0,
)

/** What `POST /api/v1/lists/export` returns for a CSV of the mixed list: a BOM, a header row, Japanese text (R18.2). */
export const exportedCsv = '﻿type,id,word\r\nvocabulary,1358280,食べる\r\n'

/** What the import endpoint returns for a small CSV (D171): the header split off, rows with file line numbers. */
export const importedRows = {
  header: [] as string[],
  rows: [
    { line: 1, cells: ['食べる', 'to eat'] },
    { line: 2, cells: ['飲む', 'to drink'] },
  ],
}

/** One of the 100 known words of the import fixture: 単語1 to 単語100, each with one entry (R19.1). */
export function knownWord(n: number) {
  return {
    entSeq: 2_000_000 + n,
    common: true,
    kanji: [`単語${n}`],
    readings: [`たんご${n}`],
    senses: [{ glosses: [`word ${n}`], partsOfSpeech: ['n'], miscTags: [] }],
  }
}

/** はし is ambiguous (two entries read it); はしる only starts with it, so an exact match must skip it (D176). */
export const hashiBridge = { entSeq: 1_000_001, common: true, kanji: ['橋'], readings: ['はし'], senses: [{ glosses: ['bridge'], partsOfSpeech: ['n'], miscTags: [] }] }
export const hashiChopsticks = { entSeq: 1_000_002, common: true, kanji: ['箸'], readings: ['はし'], senses: [{ glosses: ['chopsticks'], partsOfSpeech: ['n'], miscTags: [] }] }
export const hashiru = { entSeq: 1_000_003, common: true, kanji: ['走る'], readings: ['はしる'], senses: [{ glosses: ['to run'], partsOfSpeech: ['v5r'], miscTags: [] }] }

/** The rows of a file of the 100 known words, one word a line (R19.1). */
export const hundredKnownRows = Array.from({ length: 100 }, (_, i) => ({ line: i + 1, cells: [`単語${i + 1}`] }))

/** A file with matched, unmatched and ambiguous rows; lines count from 1 (R19.2). */
export const messyRows = {
  header: [] as string[],
  rows: [
    { line: 1, cells: ['単語1', 'one'] },
    { line: 2, cells: ['存在しない'] },
    { line: 3, cells: ['はし'] },
    { line: 4, cells: ['猫'] },
    { line: 5, cells: ['食べ'] },
  ],
}

/** The rows of a file this app exported for the mixed list: a type,id header and the list's order (R18.2, R19.1). */
export const exportedMixedRows = {
  header: ['type', 'id', 'word'],
  rows: [
    { line: 2, cells: ['vocabulary', '1358280', '食べる'] },
    { line: 3, cells: ['kanji', '猫', '猫'] },
    { line: 4, cells: ['name', '5002725', 'さくら'] },
    { line: 5, cells: ['sentence', '193344', 'x'] },
  ],
}
