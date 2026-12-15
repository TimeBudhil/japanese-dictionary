import { API_BASE } from './config'

export interface SearchResponse {
  page: { totalElements: number }
}

export async function search(q: string): Promise<SearchResponse> {
  const url = new URL('/api/v1/search', API_BASE)
  url.searchParams.set('q', q)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as SearchResponse
}

export interface KanjiDetail {
  character: string
  meanings: string[]
  onyomi: string[]
  kunyomi: string[]
  strokePaths: string[]
}

export interface VocabEntry {
  entSeq: number
  common: boolean
  kanji: string[]
  readings: string[]
}

export async function getKanji(char: string): Promise<KanjiDetail> {
  const res = await fetch(new URL(`/api/v1/kanji/${encodeURIComponent(char)}`, API_BASE))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as KanjiDetail
}

/** Active words whose writing contains the kanji, common first (R1.5). */
export async function getWordsUsingKanji(char: string): Promise<VocabEntry[]> {
  const url = new URL('/api/v1/vocabulary', API_BASE)
  url.searchParams.set('containsKanji', char)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return ((await res.json()) as { content: VocabEntry[] }).content
}
