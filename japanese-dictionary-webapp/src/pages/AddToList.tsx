import { useEffect, useState, type FormEvent } from 'react'
import {
  addEntry,
  createList,
  EntryLimitError,
  getLists,
  ListLimitError,
  type DeviceList,
  type ListEntry,
} from '../lists/store'
import { strings } from '../strings'

type Notice = { kind: 'status' | 'alert'; text: string }

/** "Add to list" for a detail page: pick a list or make one, and save the entry (R23.2, R17.2, D168). */
export function AddToList({ entry }: { entry: ListEntry }) {
  const [open, setOpen] = useState(false)
  const [lists, setLists] = useState<DeviceList[]>([])
  const [picked, setPicked] = useState('')
  const [newName, setNewName] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    if (!open) return
    let live = true
    void getLists().then((l) => {
      if (!live) return
      setLists(l)
      setPicked((p) => (l.some((x) => x.id === p) ? p : (l[0]?.id ?? '')))
    })
    return () => {
      live = false
    }
  }, [open])

  async function save(list: DeviceList) {
    try {
      const result = await addEntry(list.id, entry)
      setNotice({ kind: 'status', text: result === 'added' ? strings.addedToList(list.name) : strings.entryAlreadyInList })
    } catch (err) {
      if (!(err instanceof EntryLimitError)) throw err
      setNotice({ kind: 'alert', text: strings.entryLimitReached })
    }
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    try {
      const list = await createList(name)
      setNewName('')
      setLists((l) => [...l, list])
      setPicked(list.id)
      await save(list)
    } catch (err) {
      if (!(err instanceof ListLimitError)) throw err
      setNotice({ kind: 'alert', text: strings.listLimitReached })
    }
  }

  if (!open) {
    return (
      <button className="btn" type="button" onClick={() => setOpen(true)}>
        {strings.addToList}
      </button>
    )
  }

  const chosen = lists.find((l) => l.id === picked)
  return (
    <section aria-label={strings.addToList}>
      {lists.length > 0 && (
        <div>
          <label htmlFor="add-to-list-pick">{strings.pickList}</label>
          <select id="add-to-list-pick" value={picked} onChange={(e) => setPicked(e.target.value)}>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <button className="btn" type="button" disabled={!chosen} onClick={() => chosen && void save(chosen)}>
            {strings.addToThisList}
          </button>
        </div>
      )}
      <form onSubmit={(e) => void onCreate(e)}>
        <label htmlFor="add-to-list-new">{strings.newListName}</label>
        <input id="add-to-list-new" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn" type="submit">{strings.createAndAdd}</button>
      </form>
      {notice && <p role={notice.kind}>{notice.text}</p>}
      <button className="btn" type="button" onClick={() => setOpen(false)}>
        {strings.closePicker}
      </button>
    </section>
  )
}
