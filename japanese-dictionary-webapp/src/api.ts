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

export interface SentenceSegment {
  surface: string
  dictionaryForm: string
  reading: string
  entSeq: number | null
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
