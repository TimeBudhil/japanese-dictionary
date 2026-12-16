/** Data-loss safeguards kept on the device: the persistent-storage request and the backup reminder (R17.6). */
const PERSIST_ASKED = 'persistRequested'
const LAST_BACKUP = 'lastBackupAt'
const FIRST_SEEN = 'firstSeenAt'
export const REMINDER_AFTER_MS = 30 * 24 * 60 * 60 * 1000

function readTime(key: string): number | null {
  try {
    const n = Number(localStorage.getItem(key))
    return Number.isFinite(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

function writeTime(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // storage unavailable: the safeguard is simply skipped
  }
}

/** Asks the browser for persistent storage once per device; a refusal or an error changes nothing. */
export async function requestPersistence(): Promise<void> {
  try {
    if (localStorage.getItem(PERSIST_ASKED) === '1') return
    const storage = typeof navigator === 'undefined' ? undefined : navigator.storage
    if (!storage || typeof storage.persist !== 'function') return
    localStorage.setItem(PERSIST_ASKED, '1')
    await storage.persist()
  } catch {
    // refused or unsupported: the app works the same
  }
}

/** Remembers the first visit, so a learner who never backs up is reminded 30 days on. */
export function noteFirstUse(): void {
  if (readTime(FIRST_SEEN) === null) writeTime(FIRST_SEEN, String(Date.now()))
}

export function recordBackup(): void {
  writeTime(LAST_BACKUP, String(Date.now()))
}

export function backupReminderDue(): boolean {
  const since = readTime(LAST_BACKUP) ?? readTime(FIRST_SEEN)
  return since !== null && Date.now() - since >= REMINDER_AFTER_MS
}
