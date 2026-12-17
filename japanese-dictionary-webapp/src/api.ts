import { API_BASE } from './config'
import type { SearchParams } from './searchQuery'

export interface VocabEntry {
  entSeq: number
  common: boolean
  kanji: string[]
  readings: string[]
  senses: { glosses: string[]; partsOfSpeech: string[]; miscTags: string[] }[]
}

export interface KanjiSummary {
  character: string
  onyomi: string[]
  kunyomi: string[]
  meanings: string[]
  strokeCount: number | null
  grade: number | null
  joyo: boolean
  frequency: number | null
}

export interface NameEntry {
  entSeq: number
  kanji: string[]
  readings: string[]
  nameTypes: string[]
  translations: string[]
}

export type SearchHit =
  | { type: 'vocabulary'; result: VocabEntry }
  | { type: 'kanji'; result: KanjiSummary }
  | { type: 'names'; result: NameEntry }

export interface DeinflectionTried {
  form: string
  chain: string[]
  wordClass: string
  matches: string[]
}

/** How the input was read (R7.6). The text fields are null for a tags-only request. */
export interface InputReport {
  typed: string | null
  inputType: string | null
  normalized: string | null
  alternativesTried: string[]
  englishAlternative: string | null
  deinflected: DeinflectionTried[]
}

export interface SearchResponse {
  content: SearchHit[]
  page: { size: number; number: number; totalElements: number; totalPages: number }
  input: InputReport
}

export async function search(params: Partial<SearchParams> & { q: string }, page = 0): Promise<SearchResponse> {
  const { q, types = [], tags = [], lang = 'auto' } = params
  const url = new URL('/api/v1/search', API_BASE)
  if (q) url.searchParams.set('q', q)
  types.forEach((t) => url.searchParams.append('types', t))
  tags.forEach((t) => url.searchParams.append('tags', t))
  if (lang !== 'auto') url.searchParams.set('lang', lang)
  if (page > 0) url.searchParams.set('page', String(page))
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as SearchResponse
}

/** One run of a written form with the kana to show above it; reading is null for okurigana and kana (D156). */
export interface FuriganaSegment {
  text: string
  reading: string | null
}

export interface FuriganaForm {
  writing: string
  reading: string
  segments: FuriganaSegment[]
}

export interface SentenceSegment {
  surface: string
  dictionaryForm: string
  reading: string
  entSeq: number | null
  furigana: FuriganaSegment[]
}

export interface Sentence {
  id: number
  japanese: string
  english: string | null
  segments: SentenceSegment[]
}

/** Returns null when the sentence does not exist (404). */
export async function getSentence(id: string): Promise<Sentence | null> {
  const res = await fetch(new URL(`/api/v1/sentences/${encodeURIComponent(id)}`, API_BASE))
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as Sentence
}

export interface VocabSense {
  glosses: string[]
  partsOfSpeech: string[]
  miscTags: string[]
}

export interface VocabEntryDetail {
  entSeq: number
  common: boolean
  kanji: string[]
  readings: string[]
  senses: VocabSense[]
  furigana?: FuriganaForm[]
}

export async function getWord(id: string): Promise<VocabEntryDetail> {
  const url = new URL(`/api/v1/vocabulary/${encodeURIComponent(id)}`, API_BASE)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as VocabEntryDetail}

export interface NameDetail {
  entSeq: number
  kanji: string[]
  readings: string[]
  nameTypes: string[]
  translations: string[]
}

export async function getName(id: string): Promise<NameDetail> {
  const res = await fetch(new URL(`/api/v1/names/${encodeURIComponent(id)}`, API_BASE))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as NameDetail
}

export interface KanjiDetail {
  character: string
  meanings: string[]
  onyomi: string[]
  kunyomi: string[]
  strokeCount?: number
  grade?: number | null
  strokePaths: string[]
}

export async function getKanji(char: string): Promise<KanjiDetail> {
  const res = await fetch(new URL(`/api/v1/kanji/${encodeURIComponent(char)}`, API_BASE))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as KanjiDetail
}

/** Active words whose writing contains the kanji, common first (R1.5). */
export async function getWordsUsingKanji(char: string): Promise<VocabEntryDetail[]> {
  const url = new URL('/api/v1/vocabulary', API_BASE)
  url.searchParams.set('containsKanji', char)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return ((await res.json()) as { content: VocabEntryDetail[] }).content
}

export interface SentenceSummary {
  id: number
  japanese: string
  english: string | null
}

/** Active sentences that list the headword, good examples first (R4.2, D97); first page only. */
export async function getSentencesForWord(word: string): Promise<SentenceSummary[]> {
  const url = new URL('/api/v1/sentences', API_BASE)
  url.searchParams.set('word', word)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return ((await res.json()) as { content: SentenceSummary[] }).content
}

export interface Radical {
  character: string
  kanjiCount: number
  /** False when the selection plus this radical matches no kanji (R40.1); absent means available. */
  available?: boolean
}

export interface RadicalGroup {
  strokeCount: number
  radicals: Radical[]
}

/** All radicals grouped by stroke count (R2.4), each marked available for the selection (R40.1). */
export async function getRadicals(selected: string[] = []): Promise<RadicalGroup[]> {
  const url = new URL('/api/v1/radicals', API_BASE)
  for (const r of selected) url.searchParams.append('selected', r)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as RadicalGroup[]
}

/** One page of kanji containing every given radical, optionally of one stroke count (R2.2, R2.3, R39.1). */
export interface RadicalMatchPage {
  content: KanjiSummary[]
  totalPages: number
}

export async function searchByRadicals(
  radicals: string[],
  options: { page?: number; size?: number; strokes?: number | null } = {},
): Promise<RadicalMatchPage> {
  const url = new URL('/api/v1/kanji', API_BASE)
  for (const r of radicals) url.searchParams.append('radicals', r)
  url.searchParams.set('size', String(options.size ?? 100))
  url.searchParams.set('page', String(options.page ?? 0))
  if (options.strokes) url.searchParams.set('strokes', String(options.strokes))
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const body = (await res.json()) as { content: KanjiSummary[]; page: { totalPages: number } }
  return { content: body.content, totalPages: body.page.totalPages }
}

/** The word of the day: a vocabulary candidate (entry id, match tier, common flag) (R10.1). */
export interface VocabCandidate {
  entSeq: number
  tier: string
  common: boolean
}

export async function getWordOfTheDay(): Promise<VocabCandidate> {
  const res = await fetch(new URL('/api/v1/lists/word-of-the-day', API_BASE))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as VocabCandidate
}

/** One word of a parsed text (R35.1); the same shape as a sentence segment. */
export type ParsedWord = SentenceSegment

/** Splits Japanese text into its words, each linked to an entry when one matches (D165). The text goes in the body, with no length limit. */
export async function parseText(text: string, signal?: AbortSignal): Promise<ParsedWord[]> {
  const res = await fetch(new URL('/api/v1/parse', API_BASE), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as ParsedWord[]
}

async function getBatch<T>(path: string, param: string, value: string, signal?: AbortSignal): Promise<T[]> {
  const url = new URL(path, API_BASE)
  url.searchParams.set(param, value)
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T[]
}

/**
 * The batch id reads (D177): up to 100 ids a call, in the requested order, retired entries
 * included (D76), unknown ids left out. Callers send at most 100; a 101st is a 400.
 */
export async function getWordsByIds(ids: number[], signal?: AbortSignal): Promise<VocabEntryDetail[]> {
  return ids.length === 0 ? [] : getBatch('/api/v1/vocabulary', 'ids', ids.join(','), signal)
}

/** The most ids one batch read takes (D177). */
export const BATCH_SIZE = 100

/** `getWordsByIds` for any number of ids: chunks of at most 100, one call each, answers joined in order. */
export async function getWordsInBatches(ids: number[], signal?: AbortSignal): Promise<VocabEntryDetail[]> {
  const chunks: number[][] = []
  for (let i = 0; i < ids.length; i += BATCH_SIZE) chunks.push(ids.slice(i, i + BATCH_SIZE))
  return (await Promise.all(chunks.map((c) => getWordsByIds(c, signal)))).flat()
}

export async function getNamesByIds(ids: number[], signal?: AbortSignal): Promise<NameDetail[]> {
  return ids.length === 0 ? [] : getBatch('/api/v1/names', 'ids', ids.join(','), signal)
}

export async function getSentencesByIds(ids: number[], signal?: AbortSignal): Promise<SentenceSummary[]> {
  return ids.length === 0 ? [] : getBatch('/api/v1/sentences', 'ids', ids.join(','), signal)
}

export async function getKanjiByChars(chars: string[], signal?: AbortSignal): Promise<KanjiDetail[]> {
  return chars.length === 0 ? [] : getBatch('/api/v1/kanji', 'chars', chars.join(''), signal)
}

/**
 * Vocabulary entries whose writing or reading is exactly `text` (D176). The services' text read
 * answers exact hits first, then prefix and gloss hits, so this asks for the largest page and
 * keeps only the exact ones.
 */
export async function findWordsExact(text: string, signal?: AbortSignal): Promise<VocabEntryDetail[]> {
  const url = new URL('/api/v1/vocabulary', API_BASE)
  url.searchParams.set('q', text)
  url.searchParams.set('size', '100')
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { content } = (await res.json()) as { content: VocabEntryDetail[] }
  return content.filter((w) => w.kanji.includes(text) || w.readings.includes(text))
}

export type PremadeKind = 'WORDS' | 'KANJI'

export interface PremadeSummary {
  slug: string
  title: string
  kind: PremadeKind
}

/** The catalogue of premade lists (R8.1). */
export async function getPremadeCatalogue(): Promise<PremadeSummary[]> {
  const res = await fetch(new URL('/api/v1/lists', API_BASE))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as PremadeSummary[]
}

export interface PremadePage {
  content: (VocabCandidate | KanjiSummary)[]
  page: { size: number; number: number; totalElements: number; totalPages: number }
}

/** One page of a premade list (D28); null when the slug is unknown (404). */
export async function getPremadeList(slug: string, page: number, size?: number): Promise<PremadePage | null> {
  const url = new URL(`/api/v1/lists/${encodeURIComponent(slug)}`, API_BASE)
  if (page > 0) url.searchParams.set('page', String(page))
  if (size !== undefined) url.searchParams.set('size', String(size))
  const res = await fetch(url)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as PremadePage
}

export type ExportFormat = 'csv' | 'tsv' | 'apkg'

/**
 * Asks the services to build a list's export file (D171): the entry ids and the fields to write per
 * entry type go in the body, the file comes back, and the services keep nothing (R17.3, R18.2). For an
 * Anki deck, `backFields` names which of the fields go on the back of the card (R18.1).
 */
export async function exportList(
  entries: { type: string; id: string }[],
  format: ExportFormat,
  fields: Record<string, string[]>,
  backFields?: Record<string, string[]>,
): Promise<Blob> {
  const res = await fetch(new URL('/api/v1/lists/export', API_BASE), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format, entries, fields, ...(backFields ? { backFields } : {}) }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.blob()
}

/** One data row of an imported file: its line in the file and its cells (D171). */
export interface ImportedRow {
  line: number
  cells: string[]
}

/** The rows the import endpoint reads from a file; `header` is empty when the file has no `type,id` header. */
export interface ImportedRows {
  header: string[]
  rows: ImportedRow[]
}

/** A file the services refused, with their reason (a 400 problem detail). */
export class ImportRefusedError extends Error {}

/**
 * Uploads a CSV, TSV or Anki deck to the stateless import endpoint and returns its rows (D171); the
 * services keep nothing. A 400 throws {@link ImportRefusedError} carrying the services' reason.
 */
export async function readImportFile(file: File): Promise<ImportedRows> {
  const body = new FormData()
  body.append('file', file)
  const res = await fetch(new URL('/api/v1/lists/import', API_BASE), { method: 'POST', body })
  if (res.status === 400) {
    const problem = (await res.json().catch(() => ({}))) as { detail?: string }
    throw new ImportRefusedError(problem.detail ?? '')
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as ImportedRows
}
