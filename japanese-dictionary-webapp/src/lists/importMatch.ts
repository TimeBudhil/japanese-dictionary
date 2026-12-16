import { findWordsExact, getKanjiByChars, getNamesByIds, getSentencesByIds, getWordsByIds } from '../api'
import type { ImportedRow, ImportedRows } from '../api'
import type { ListEntry } from './store'

/** Lookups in flight at once (D176). */
export const MAX_IN_FLIGHT = 4

/** Ids a batch read takes (D177). */
const BATCH = 100

/** A row that did not give exactly one entry, kept with its file line for the import report (R19.2, task 23). */
export interface RowIssue extends ImportedRow {
  reason: 'none' | 'ambiguous'
}

export interface MatchResult {
  /** The matched entries in file order, one per matched row. */
  entries: ListEntry[]
  /** Unmatched and ambiguous rows in file order. */
  issues: RowIssue[]
}

export interface MatchOptions {
  signal?: AbortSignal
  /** Called as rows finish, with the rows done and the rows in all. */
  onProgress?: (done: number, total: number) => void
}

type Outcome = ListEntry | 'none' | 'ambiguous'

const TYPES = new Set(['vocabulary', 'kanji', 'name', 'sentence'])
const SINGLE_KANJI = /^\p{Script=Han}$/u

/** Runs the jobs with at most {@link MAX_IN_FLIGHT} at a time; stops starting new ones once aborted. */
async function runPool(jobs: (() => Promise<void>)[], signal?: AbortSignal): Promise<void> {
  let next = 0
  const worker = async () => {
    while (next < jobs.length) {
      signal?.throwIfAborted()
      await jobs[next++]()
    }
  }
  await Promise.all(Array.from({ length: Math.min(MAX_IN_FLIGHT, jobs.length) }, worker))
}

const chunks = <T>(xs: T[]): T[][] => Array.from({ length: Math.ceil(xs.length / BATCH) }, (_, i) => xs.slice(i * BATCH, (i + 1) * BATCH))

/** The ids a batch read of this type finds; unknown ids are left out. */
async function existing(type: string, ids: string[], signal?: AbortSignal): Promise<Set<string>> {
  switch (type) {
    case 'vocabulary':
      return new Set((await getWordsByIds(ids.map(Number), signal)).map((w) => String(w.entSeq)))
    case 'name':
      return new Set((await getNamesByIds(ids.map(Number), signal)).map((n) => String(n.entSeq)))
    case 'sentence':
      return new Set((await getSentencesByIds(ids.map(Number), signal)).map((s) => String(s.id)))
    default:
      return new Set((await getKanjiByChars(ids, signal)).map((k) => k.character))
  }
}

/** Rows of this app's own export: the type and id columns say what the entry is, so a batch read only checks it exists (D176). */
function exactJobs(rows: ImportedRow[], outcomes: Outcome[], tick: (n: number) => void, signal?: AbortSignal) {
  const byType = new Map<string, number[]>()
  rows.forEach((row, i) => {
    const type = row.cells[0]?.trim() ?? ''
    const id = row.cells[1]?.trim() ?? ''
    const numeric = type === 'kanji' || /^\d+$/.test(id)
    if (!TYPES.has(type) || !id || !numeric) {
      outcomes[i] = 'none'
      tick(1)
      return
    }
    byType.set(type, [...(byType.get(type) ?? []), i])
  })
  return [...byType].flatMap(([type, indexes]) =>
    chunks(indexes).map((chunk) => async () => {
      const ids = [...new Set(chunk.map((i) => rows[i].cells[1].trim()))]
      const found = await existing(type, ids, signal)
      for (const i of chunk) {
        const id = rows[i].cells[1].trim()
        outcomes[i] = found.has(type === 'kanji' ? id : String(Number(id))) ? { type, id } : 'none'
      }
      tick(chunk.length)
    }),
  )
}

/** Any other file: the first column is a single kanji (as a kanji) or an exact vocabulary writing or reading (D176). */
function lookupJobs(rows: ImportedRow[], outcomes: Outcome[], tick: (n: number) => void, signal?: AbortSignal) {
  return rows.map((row, i) => async () => {
    const text = row.cells[0]?.trim() ?? ''
    if (!text) outcomes[i] = 'none'
    else if (SINGLE_KANJI.test(text)) {
      const kanji = await getKanjiByChars([text], signal)
      outcomes[i] = kanji.length === 1 ? { type: 'kanji', id: kanji[0].character } : 'none'
    } else {
      const words = await findWordsExact(text, signal)
      outcomes[i] = words.length === 1 ? { type: 'vocabulary', id: String(words[0].entSeq) } : words.length === 0 ? 'none' : 'ambiguous'
    }
    tick(1)
  })
}

/**
 * Matches an imported file's rows to dictionary entries (R19.1, D176): rows of this app's export by
 * type and id, others by their first column. Four requests run at a time; aborting the signal
 * stops starting new ones and rejects with the abort reason. Rows with no match, or more than one,
 * are returned as issues with their line numbers (R19.2).
 */
export async function matchRows(file: ImportedRows, { signal, onProgress }: MatchOptions = {}): Promise<MatchResult> {
  const { rows } = file
  const outcomes: Outcome[] = new Array(rows.length).fill('none')
  let done = 0
  const tick = (n: number) => {
    done += n
    onProgress?.(done, rows.length)
  }
  const exact = file.header[0] === 'type' && file.header[1] === 'id'
  onProgress?.(0, rows.length)
  await runPool((exact ? exactJobs : lookupJobs)(rows, outcomes, tick, signal), signal)
  signal?.throwIfAborted()

  const entries: ListEntry[] = []
  const issues: RowIssue[] = []
  rows.forEach((row, i) => {
    const o = outcomes[i]
    if (typeof o === 'string') issues.push({ ...row, reason: o })
    else entries.push(o)
  })
  return { entries, issues }
}
