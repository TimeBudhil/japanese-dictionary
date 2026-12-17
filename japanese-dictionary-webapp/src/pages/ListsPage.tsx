import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createList, deleteList, getLists, ListLimitError, renameList, type DeviceList } from '../lists/store'
import { BackupPanel } from './BackupPanel'
import { strings } from '../strings'
import './Rows.css'

/** Device lists: create, rename, delete with confirmation (R17.1, R17.5). */
export function ListsPage() {
  const [lists, setLists] = useState<DeviceList[] | null>(null)
  const [newName, setNewName] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)
  const [deleting, setDeleting] = useState<DeviceList | null>(null)

  async function refresh() {
    setLists(await getLists())
  }

  useEffect(() => {
    let live = true
    void getLists().then((l) => {
      if (live) setLists(l)
    })
    return () => {
      live = false
    }
  }, [])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    try {
      await createList(name)
      setNewName('')
      setMessage(null)
    } catch (err) {
      if (!(err instanceof ListLimitError)) throw err
      setMessage(strings.listLimitReached)
    }
    await refresh()
  }

  async function onRename(e: FormEvent) {
    e.preventDefault()
    if (!renaming) return
    const name = renaming.name.trim()
    if (name) await renameList(renaming.id, name)
    setRenaming(null)
    await refresh()
  }

  async function onDelete() {
    if (!deleting) return
    await deleteList(deleting.id)
    setDeleting(null)
    setMessage(null)
    await refresh()
  }

  return (
    <section aria-labelledby="lists-heading">
      <h2 id="lists-heading">{strings.listsHeading}</h2>
      <p>
        <Link className="btn" to="/premade">{strings.browsePremade}</Link>
      </p>
      <form onSubmit={(e) => void onCreate(e)}>
        <label htmlFor="new-list-name">{strings.newListName}</label>
        <input id="new-list-name" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn" type="submit">{strings.createList}</button>
      </form>
      {message && <p role="alert">{message}</p>}
      <BackupPanel onChanged={() => void refresh()} />
      {lists && lists.length === 0 && <p>{strings.noLists}</p>}
      {lists && lists.length > 0 && (
        <ul className="rows">
          {lists.map((l) => (
            <li key={l.id}>
              {renaming?.id === l.id ? (
                <form onSubmit={(e) => void onRename(e)}>
                  <label htmlFor={`rename-${l.id}`}>{strings.listNameLabel}</label>
                  <input
                    id={`rename-${l.id}`}
                    value={renaming.name}
                    onChange={(e) => setRenaming({ id: l.id, name: e.target.value })}
                  />
                  <button className="btn" type="submit">{strings.saveListName}</button>
                </form>
              ) : (
                <>
                  <Link className="row-main" to={`/lists/${l.id}`}>{l.name}</Link>
                  <span className="row-meta">{strings.entryCount(l.entries.length)}</span>
                  <span className="row-actions">
                    <button className="btn-text" type="button" aria-label={strings.renameList(l.name)} onClick={() => setRenaming({ id: l.id, name: l.name })}>
                      {strings.rename}
                    </button>
                    <button className="btn-text" type="button" aria-label={strings.deleteList(l.name)} onClick={() => setDeleting(l)}>
                      {strings.delete}
                    </button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <div role="alertdialog" aria-labelledby="confirm-delete-text">
          <p id="confirm-delete-text">{strings.confirmDeleteText(deleting.name)}</p>
          <button className="btn" type="button" onClick={() => void onDelete()}>
            {strings.confirmDelete}
          </button>
          <button className="btn" type="button" onClick={() => setDeleting(null)}>
            {strings.cancel}
          </button>
        </div>
      )}
    </section>
  )
}
