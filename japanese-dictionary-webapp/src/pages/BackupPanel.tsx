import { useState, type ChangeEvent } from 'react'
import { backupReminderDue, recordBackup } from '../backupSafeguards'
import { BackupError, buildBackup, parseBackup, planMerge } from '../lists/backup'
import { addLists, getLists, ListLimitError, replaceAllLists, type DeviceList } from '../lists/store'
import { strings } from '../strings'

/** One-click backup of all lists, and restore with Replace all or Merge (R17.6, D178, F2.5). */
export function BackupPanel({ onChanged }: { onChanged: () => void }) {
  const [message, setMessage] = useState<string | null>(null)
  const [reminder, setReminder] = useState(backupReminderDue)
  const [pending, setPending] = useState<{ device: DeviceList[]; file: DeviceList[] } | null>(null)

  async function onBackUp() {
    const blob = new Blob([buildBackup(await getLists())], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = strings.backupFileName
    a.click()
    URL.revokeObjectURL(url)
    recordBackup()
    setReminder(false)
    setMessage(null)
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const text = await new Promise<string>((res, rej) => {
        const r = new FileReader()
        r.onload = () => res(r.result as string)
        r.onerror = () => rej(new BackupError(strings.backupNotJson))
        r.readAsText(f)
      })
      setPending({ device: await getLists(), file: parseBackup(text) })
      setMessage(null)
    } catch (err) {
      if (!(err instanceof BackupError)) throw err
      setPending(null)
      setMessage(err.message)
    }
  }

  async function apply(mode: 'replace' | 'merge') {
    if (!pending) return
    try {
      if (mode === 'replace') await replaceAllLists(pending.file)
      else await addLists(planMerge(await getLists(), pending.file))
      setMessage(null)
    } catch (err) {
      if (!(err instanceof ListLimitError)) throw err
      setMessage(strings.listLimitReached)
    }
    setPending(null)
    onChanged()
  }

  return (
    <div>
      {reminder && <p role="status">{strings.backupReminder}</p>}
      <button className="btn" type="button" onClick={() => void onBackUp()}>
        {strings.backUp}
      </button>{' '}
      <label className="btn" htmlFor="restore-file">
        {strings.restoreFile}
        <input className="visually-hidden" id="restore-file" type="file" accept="application/json,.json" onChange={(e) => void onFile(e)} />
      </label>
      {message && <p role="alert">{message}</p>}
      {pending && (
        <div role="dialog" aria-labelledby="restore-heading">
          <h3 id="restore-heading">{strings.restoreHeading}</h3>
          <p>{strings.restoreCounts(pending.device.length, pending.file.length)}</p>
          <button className="btn" type="button" onClick={() => void apply('replace')}>
            {strings.replaceAll}
          </button>{' '}
          <button className="btn" type="button" onClick={() => void apply('merge')}>
            {strings.merge}
          </button>{' '}
          <button className="btn" type="button" onClick={() => setPending(null)}>
            {strings.cancel}
          </button>
        </div>
      )}
    </div>
  )
}
