import { getKanjiByChars, getNamesByIds, getSentencesByIds, getWordsInBatches } from '../api'
import { strings } from '../strings'
import type { ListEntry } from './store'

/** The four kinds of entry a list holds, in the words the store saves them under (R17.2). */
export type EntryType = 'vocabulary' | 'kanji' | 'name' | 'sentence'

/** The page an entry opens. */
export function entryRoute(e: ListEntry): string {
  const id = encodeURIComponent(e.id)
  switch (e.type as EntryType) {
    case 'kanji':
      return `/kanji/${id}`
    case 'name':
      return `/name/${id}`
    case 'sentence':
      return `/sentence/${id}`
    default:
      return `/word/${id}`
  }
}

export const entryKey = (e: ListEntry) => `${e.type}:${e.id}`

/** What a row shows for one entry. */
export interface EntryLabel {
  label: string
  gloss: string
}

const join = (xs: string[]) => xs.join(strings.glossSeparator)

/**
 * One batch read per type, then each entry's label and gloss in the order given; an id the
 * services do not know comes back null (D177).
 */
export async function describeEntries(entries: ListEntry[]): Promise<(EntryLabel | null)[]> {
  const ofType = (t: EntryType) => entries.filter((e) => e.type === t).map((e) => e.id)
  const [words, kanji, names, sentences] = await Promise.all([
    getWordsInBatches(ofType('vocabulary').map(Number)),
    getKanjiByChars(ofType('kanji')),
    getNamesByIds(ofType('name').map(Number)),
    getSentencesByIds(ofType('sentence').map(Number)),
  ])
  const found = new Map<string, EntryLabel>()
  for (const w of words) found.set(`vocabulary:${w.entSeq}`, { label: w.kanji[0] ?? w.readings[0], gloss: join(w.senses[0]?.glosses ?? []) })
  for (const k of kanji) found.set(`kanji:${k.character}`, { label: k.character, gloss: join(k.meanings) })
  for (const n of names) found.set(`name:${n.entSeq}`, { label: n.kanji[0] ?? n.readings[0], gloss: join(n.translations) })
  for (const s of sentences) found.set(`sentence:${s.id}`, { label: s.japanese, gloss: s.english ?? '' })
  return entries.map((e) => found.get(entryKey(e)) ?? null)
}
