import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { RowIssue } from './importMatch'

/** One saved entry: every id is text so a kanji character fits beside an ent_seq (R17.2). */
export interface ListEntry {
  type: string
  id: string
}

/** The rows an import could not match, kept with the list it made until the learner dismisses them (R19.2, R23.3). */
export interface ImportReport {
  imported: number
  issues: RowIssue[]
}

export interface DeviceList {
  id: string
  name: string
  entries: ListEntry[]
  createdAt: number
  importReport?: ImportReport
}

interface ListsDb extends DBSchema {
  lists: { key: string; value: DeviceList }
}

/** At most 100 lists (D168, R17.5). */
export const MAX_LISTS = 100

/** At most 50,000 entries a list (D168, R17.5). */
export const MAX_ENTRIES = 50_000

export class EntryLimitError extends Error {
  constructor() {
    super('entry limit reached')
  }
}

export class ListLimitError extends Error {
  constructor() {
    super('list limit reached')
  }
}

let dbPromise: Promise<IDBPDatabase<ListsDb>> | null = null

function db(): Promise<IDBPDatabase<ListsDb>> {
  dbPromise ??= openDB<ListsDb>('jd-lists', 1, {
    upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }),
    terminated: () => {
      dbPromise = null
    },
  })
  return dbPromise
}

/** Lists live only on the device, in IndexedDB; nothing here touches the network (D179, R17.3). */
export async function getLists(): Promise<DeviceList[]> {
  const all = await (await db()).getAll('lists')
  return all.sort((a, b) => a.createdAt - b.createdAt)
}

export async function createList(name: string): Promise<DeviceList> {
  const d = await db()
  if ((await d.count('lists')) >= MAX_LISTS) throw new ListLimitError()
  const list: DeviceList = { id: crypto.randomUUID(), name, entries: [], createdAt: Date.now() }
  await d.put('lists', list)
  return list
}

/** Makes a list holding the entries in order, each once, in one write; over a cap nothing is written (R36.3, R17.5). */
export async function createListWithEntries(name: string, entries: ListEntry[], importReport?: ImportReport): Promise<DeviceList> {
  const seen = new Set<string>()
  const unique = entries.filter((e) => {
    const key = `${e.type}\u0000${e.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (unique.length > MAX_ENTRIES) throw new EntryLimitError()
  const tx = (await db()).transaction('lists', 'readwrite')
  if ((await tx.store.count()) >= MAX_LISTS) throw new ListLimitError()
  const list: DeviceList = { id: crypto.randomUUID(), name, entries: unique, createdAt: Date.now(), ...(importReport && { importReport }) }
  await tx.store.put(list)
  await tx.done
  return list
}

/** Renames in one transaction so the entries are read and written back untouched. */
export async function renameList(id: string, name: string): Promise<void> {
  const tx = (await db()).transaction('lists', 'readwrite')
  const list = await tx.store.get(id)
  if (list) await tx.store.put({ ...list, name })
  await tx.done
}

/** Clears a list's import report; the entries stay as they are. */
export async function dismissImportReport(listId: string): Promise<void> {
  const tx = (await db()).transaction('lists', 'readwrite')
  const list = await tx.store.get(listId)
  if (list) {
    const rest = { ...list }
    delete rest.importReport
    await tx.store.put(rest)
  }
  await tx.done
}

export async function deleteList(id: string): Promise<void> {
  await (await db()).delete('lists', id)
}

export async function getList(id: string): Promise<DeviceList | null> {
  return (await (await db()).get('lists', id)) ?? null
}

/** Appends an entry in order; an entry already there changes nothing; the 50,001st is refused (R17.2, R17.5). */
export async function addEntry(listId: string, entry: ListEntry): Promise<'added' | 'exists'> {
  const tx = (await db()).transaction('lists', 'readwrite')
  const list = await tx.store.get(listId)
  if (!list) throw new Error('no such list')
  if (list.entries.some((e) => e.type === entry.type && e.id === entry.id)) return 'exists'
  if (list.entries.length >= MAX_ENTRIES) throw new EntryLimitError()
  await tx.store.put({ ...list, entries: [...list.entries, entry] })
  await tx.done
  return 'added'
}

export async function removeEntry(listId: string, entry: ListEntry): Promise<void> {
  const tx = (await db()).transaction('lists', 'readwrite')
  const list = await tx.store.get(listId)
  if (list) {
    await tx.store.put({ ...list, entries: list.entries.filter((e) => !(e.type === entry.type && e.id === entry.id)) })
  }
  await tx.done
}

/** Swaps every list for the given ones in one transaction (restore, Replace all; D178). */
export async function replaceAllLists(lists: DeviceList[]): Promise<void> {
  const tx = (await db()).transaction('lists', 'readwrite')
  await tx.store.clear()
  for (const l of lists) await tx.store.put(l)
  await tx.done
}

/** Adds lists without touching any existing one (restore, Merge); refused whole past the cap (D168). */
export async function addLists(lists: DeviceList[]): Promise<void> {
  const tx = (await db()).transaction('lists', 'readwrite')
  if ((await tx.store.count()) + lists.length > MAX_LISTS) {
    tx.abort()
    await tx.done.catch(() => undefined)
    throw new ListLimitError()
  }
  for (const l of lists) await tx.store.add(l)
  await tx.done
}

/** Test hook: drop the cached connection so a deleted database is reopened. */
export function closeListsDb(): void {
  void dbPromise?.then((d) => d.close())
  dbPromise = null
}
