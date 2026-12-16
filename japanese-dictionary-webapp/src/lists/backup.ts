import { MAX_ENTRIES, MAX_LISTS, type DeviceList, type ImportReport } from './store'
import { strings } from '../strings'

const APP = 'japanese-dictionary-lists'

/** Bump when the file's shape changes; a file with a higher number is refused (D178). */
export const BACKUP_VERSION = 1

export class BackupError extends Error {}

export function buildBackup(lists: DeviceList[]): string {
  return JSON.stringify({ app: APP, version: BACKUP_VERSION, lists }, null, 2)
}

function isList(x: unknown): x is DeviceList {
  if (typeof x !== 'object' || x === null) return false
  const l = x as Record<string, unknown>
  return (
    typeof l.id === 'string' &&
    typeof l.name === 'string' &&
    typeof l.createdAt === 'number' &&
    Array.isArray(l.entries) &&
    l.entries.length <= MAX_ENTRIES &&
    l.entries.every((e) => typeof e === 'object' && e !== null && typeof (e as { type?: unknown }).type === 'string' && typeof (e as { id?: unknown }).id === 'string')
  )
}

/** A list's import report (R19.2), or nothing when the file has none or it is malformed: the lists still restore. */
function readReport(x: unknown): ImportReport | undefined {
  if (typeof x !== 'object' || x === null) return undefined
  const r = x as { imported?: unknown; issues?: unknown }
  if (typeof r.imported !== 'number' || !Array.isArray(r.issues)) return undefined
  const issues: ImportReport['issues'] = []
  for (const i of r.issues as Record<string, unknown>[]) {
    const ok =
      typeof i === 'object' &&
      i !== null &&
      typeof i.line === 'number' &&
      Array.isArray(i.cells) &&
      i.cells.every((c) => typeof c === 'string') &&
      (i.reason === 'none' || i.reason === 'ambiguous')
    if (!ok) return undefined
    issues.push({ line: i.line as number, cells: i.cells as string[], reason: i.reason as 'none' | 'ambiguous' })
  }
  return { imported: r.imported, issues }
}

/** Reads a backup file's text, or throws a BackupError whose message is the reason (R17.6). */
export function parseBackup(text: string): DeviceList[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError(strings.backupNotJson)
  }
  const f = data as { app?: unknown; version?: unknown; lists?: unknown }
  if (typeof data !== 'object' || data === null || f.app !== APP || typeof f.version !== 'number') {
    throw new BackupError(strings.backupWrongFormat)
  }
  if (f.version > BACKUP_VERSION) throw new BackupError(strings.backupNewerVersion)
  if (!Array.isArray(f.lists) || f.lists.length > MAX_LISTS || !f.lists.every(isList)) {
    throw new BackupError(strings.backupWrongFormat)
  }
  return f.lists.map((l) => {
    const importReport = readReport(l.importReport)
    return {
      id: l.id,
      name: l.name,
      entries: l.entries.map((e) => ({ type: e.type, id: e.id })),
      createdAt: l.createdAt,
      ...(importReport && { importReport }),
    }
  })
}

/** Lists to add on Merge: a clashing name becomes a copy marked " (restored)"; ids that clash get fresh ones. */
export function planMerge(device: DeviceList[], fromFile: DeviceList[]): DeviceList[] {
  const names = new Set(device.map((l) => l.name))
  const ids = new Set(device.map((l) => l.id))
  return fromFile.map((l) => {
    let name = l.name
    while (names.has(name)) name += strings.restoredSuffix
    names.add(name)
    const id = ids.has(l.id) ? crypto.randomUUID() : l.id
    ids.add(id)
    return { ...l, id, name }
  })
}
