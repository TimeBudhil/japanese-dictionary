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
