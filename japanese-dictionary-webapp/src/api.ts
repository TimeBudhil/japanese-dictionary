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
