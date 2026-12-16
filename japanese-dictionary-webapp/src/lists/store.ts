import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/** One saved entry: every id is text so a kanji character fits beside an ent_seq (R17.2). */
export interface ListEntry {
  type: string
  id: string
}

export interface DeviceList {
  id: string
  name: string
  entries: ListEntry[]
  createdAt: number
}

interface ListsDb extends DBSchema {
  lists: { key: string; value: DeviceList }
}

/** At most 100 lists (D168, R17.5). */
export const MAX_LISTS = 100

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

/** Renames in one transaction so the entries are read and written back untouched. */
export async function renameList(id: string, name: string): Promise<void> {
  const tx = (await db()).transaction('lists', 'readwrite')
  const list = await tx.store.get(id)
  if (list) await tx.store.put({ ...list, name })
  await tx.done
}

export async function deleteList(id: string): Promise<void> {
  await (await db()).delete('lists', id)
}

/** Test hook: drop the cached connection so a deleted database is reopened. */
export function closeListsDb(): void {
  void dbPromise?.then((d) => d.close())
  dbPromise = null
}
