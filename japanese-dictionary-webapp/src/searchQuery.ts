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
