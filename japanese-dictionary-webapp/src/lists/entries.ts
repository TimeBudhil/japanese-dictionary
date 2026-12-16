import { getKanjiByChars, getNamesByIds, getSentencesByIds, getWordsInBatches } from '../api'
import { strings } from '../strings'
import type { ListEntry } from './store'

/** The four kinds of entry a list holds, in the words the store saves them under (R17.2). */
export type EntryType = 'vocabulary' | 'kanji' | 'name' | 'sentence'

/** What a row shows for one entry. */
export interface EntryLabel {
  label: string
  gloss: string
}

/** One kind of entry: where it opens and how a batch of its ids is read (D177). */
interface EntryKind {
  route: (id: string) => string
  /** The entries the services know among `ids`, each with its id as the list stores it. */
  fetch: (ids: string[], signal?: AbortSignal) => Promise<(EntryLabel & { id: string })[]>
}

const join = (xs: string[]) => xs.join(strings.glossSeparator)
const nums = (ids: string[]) => ids.map(Number)

/** The one per-type table: add an entry type here and nowhere else. */
export const ENTRY_KINDS: Record<EntryType, EntryKind> = {
  vocabulary: {
    route: (id) => `/word/${id}`,
    fetch: async (ids, signal) =>
      (await getWordsInBatches(nums(ids), signal)).map((w) => ({ id: String(w.entSeq), label: w.kanji[0] ?? w.readings[0], gloss: join(w.senses[0]?.glosses ?? []) })),
  },
  kanji: {
    route: (id) => `/kanji/${id}`,
    fetch: async (ids, signal) => (await getKanjiByChars(ids, signal)).map((k) => ({ id: k.character, label: k.character, gloss: join(k.meanings) })),
  },
  name: {
    route: (id) => `/name/${id}`,
    fetch: async (ids, signal) =>
      (await getNamesByIds(nums(ids), signal)).map((n) => ({ id: String(n.entSeq), label: n.kanji[0] ?? n.readings[0], gloss: join(n.translations) })),
  },
  sentence: {
    route: (id) => `/sentence/${id}`,
    fetch: async (ids, signal) => (await getSentencesByIds(nums(ids), signal)).map((s) => ({ id: String(s.id), label: s.japanese, gloss: s.english ?? '' })),
  },
}

/** Whether a stored type string is one of the four kinds. */
export const isEntryType = (type: string): type is EntryType => Object.hasOwn(ENTRY_KINDS, type)

/** The page an entry opens. */
export function entryRoute(e: ListEntry): string {
  return ENTRY_KINDS[isEntryType(e.type) ? e.type : 'vocabulary'].route(encodeURIComponent(e.id))
}

export const entryKey = (e: ListEntry) => `${e.type}:${e.id}`

/**
 * One batch read per type, then each entry's label and gloss in the order given; an id the
 * services do not know comes back null (D177).
 */
export async function describeEntries(entries: ListEntry[]): Promise<(EntryLabel | null)[]> {
  const types = Object.keys(ENTRY_KINDS) as EntryType[]
  const found = new Map<string, EntryLabel>()
  await Promise.all(
    types.map(async (type) => {
      const ids = entries.filter((e) => e.type === type).map((e) => e.id)
      for (const { id, ...label } of await ENTRY_KINDS[type].fetch(ids)) found.set(`${type}:${id}`, label)
    }),
  )
  return entries.map((e) => found.get(entryKey(e)) ?? null)
}
