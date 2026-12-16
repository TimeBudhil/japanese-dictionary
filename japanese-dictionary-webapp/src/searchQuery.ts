export type SearchType = 'vocabulary' | 'kanji' | 'names' | 'sentences'
export type Lang = 'auto' | 'ja' | 'en'

const TYPE_TAGS: Record<string, SearchType> = {
  '#words': 'vocabulary',
  '#kanji': 'kanji',
  '#names': 'names',
  '#sentences': 'sentences',
}

export interface SearchParams {
  q: string
  types: SearchType[]
  tags: string[]
  lang: Lang
}

/**
 * Splits the box text into query, types and tags (R20.5, D112). `#words`, `#kanji`, `#names` and
 * `#sentences` pick types and any other `#tag` filters. Tags apply to vocabulary only (D126), so
 * with tags no types are sent.
 */
export function parseSearchInput(text: string, pickedTypes: SearchType[], lang: Lang): SearchParams {
  const words: string[] = []
  const hashTypes: SearchType[] = []
  const tags: string[] = []
  for (const token of text.trim().split(/\s+/)) {
    if (token.length > 1 && token.startsWith('#')) {
      const type = TYPE_TAGS[token.toLowerCase()]
      if (type) hashTypes.push(type)
      else tags.push(token.slice(1))
    } else if (token) words.push(token)
  }
  const types = tags.length > 0 ? [] : hashTypes.length > 0 ? hashTypes : pickedTypes
  return { q: words.join(' '), types, tags, lang }
}

/** The `/search?q=&types=&tags=&lang=&page=` URL for a search (D173); page is 0-based like the API. */
export function searchUrl(params: SearchParams, page = 0): string {
  const u = new URLSearchParams()
  if (params.q) u.set('q', params.q)
  params.types.forEach((t) => u.append('types', t))
  params.tags.forEach((t) => u.append('tags', t))
  if (params.lang !== 'auto') u.set('lang', params.lang)
  if (page > 0) u.set('page', String(page))
  return `/search?${u.toString()}`
}

const TYPES: SearchType[] = ['vocabulary', 'kanji', 'names', 'sentences']

/** Reads a search back out of the URL; unknown values are dropped. */
export function paramsFromUrl(u: URLSearchParams): { params: SearchParams; page: number } {
  const lang = u.get('lang')
  const page = Number(u.get('page') ?? 0)
  return {
    params: {
      q: u.get('q') ?? '',
      types: u.getAll('types').filter((t): t is SearchType => (TYPES as string[]).includes(t)),
      tags: u.getAll('tags'),
      lang: lang === 'ja' || lang === 'en' ? lang : 'auto',
    },
    page: Number.isInteger(page) && page > 0 ? page : 0,
  }
}
