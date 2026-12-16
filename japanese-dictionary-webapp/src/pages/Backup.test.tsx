import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { closeListsDb, getLists } from '../lists/store'
import { strings } from '../strings'

type Seed = { id: string; name: string; entries: { type: string; id: string }[]; createdAt?: number }

function renderLists() {
  return render(
    <MemoryRouter initialEntries={['/lists']}>
      <App />
    </MemoryRouter>,
  )
}

async function seed(lists: Seed[]) {
  const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
  for (const [i, l] of lists.entries()) await db.put('lists', { createdAt: i, ...l })
  db.close()
}

async function wipeDevice() {
  closeListsDb()
  await new Promise<void>((done) => {
    const req = indexedDB.deleteDatabase('jd-lists')
    req.onsuccess = req.onerror = req.onblocked = () => done()
  })
}

/** Click Back up and return the text of the file the browser was asked to save. */
async function backUp(user: ReturnType<typeof userEvent.setup>): Promise<string> {
  let blob: Blob | undefined
  URL.createObjectURL = (b: Blob | MediaSource) => {
    blob = b as Blob
    return 'blob:backup'
  }
  URL.revokeObjectURL = () => undefined
  HTMLAnchorElement.prototype.click = () => undefined
  await user.click(await screen.findByRole('button', { name: strings.backUp }))
  expect(blob).toBeDefined()
  return await new Promise<string>((res) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.readAsText(blob as Blob)
  })
}

async function restoreFrom(user: ReturnType<typeof userEvent.setup>, text: string) {
  const file = new File([text], 'backup.json', { type: 'application/json' })
  await user.upload(screen.getByLabelText(strings.restoreFile), file)
}

const mixed: Seed[] = [
  { id: 'a', createdAt: 1, name: 'Verbs', entries: [{ type: 'vocabulary', id: '1358280' }, { type: 'kanji', id: '食' }, { type: 'sentence', id: '170682' }] },
  { id: 'b', createdAt: 2, name: 'Names', entries: [{ type: 'name', id: '5000001' }, { type: 'vocabulary', id: '1' }] },
]

const file = (lists: Seed[]) => JSON.stringify({ app: 'japanese-dictionary-lists', version: 1, lists })

describe('Backup and restore (R17.6, D178)', () => {
  it('back up, clear site data, restore: the lists are identical, order included', async () => {
    await seed(mixed)
    const user = userEvent.setup()
    const first = renderLists()
    const text = await backUp(user)
    const before = await getLists()
    first.unmount()
    await wipeDevice()
    renderLists()
    await screen.findByText(strings.noLists)
    await restoreFrom(user, text)
    await user.click(await screen.findByRole('button', { name: strings.replaceAll }))
    await screen.findByText('Verbs')
    expect(await getLists()).toEqual(before)
  })

  it('the restore dialog shows how many lists the device and the file hold', async () => {
    await seed([mixed[0]])
    const user = userEvent.setup()
    renderLists()
    await screen.findByText('Verbs')
    await restoreFrom(user, file(mixed.map((l) => ({ ...l, id: l.id + 'x' }))))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(strings.restoreCounts(1, 2))).toBeInTheDocument()
    expect(await axe(dialog)).toHaveNoViolations()
  })

  it('Replace all leaves exactly the file lists', async () => {
    await seed([{ id: 'old', name: 'Old', entries: [{ type: 'kanji', id: '日' }] }])
    const user = userEvent.setup()
    renderLists()
    await screen.findByText('Old')
    await restoreFrom(user, file(mixed))
    await user.click(await screen.findByRole('button', { name: strings.replaceAll }))
    await screen.findByText('Verbs')
    expect((await getLists()).map((l) => [l.id, l.name, l.entries])).toEqual(mixed.map((l) => [l.id, l.name, l.entries]))
  })

  it('Merge keeps a clashing name as a copy marked (restored) and overwrites nothing', async () => {
    const mine = { id: 'm', name: 'Verbs', entries: [{ type: 'kanji', id: '日' }] }
    await seed([mine])
    const user = userEvent.setup()
    renderLists()
    await screen.findByText('Verbs')
    await restoreFrom(user, file(mixed))
    await user.click(await screen.findByRole('button', { name: strings.merge }))
    await screen.findByText('Verbs (restored)')
    const lists = await getLists()
    expect(lists.map((l) => l.name).sort()).toEqual(['Names', 'Verbs', 'Verbs (restored)'])
    expect(lists.find((l) => l.id === 'm')?.entries).toEqual(mine.entries)
    expect(lists.find((l) => l.name === 'Verbs (restored)')?.entries).toEqual(mixed[0].entries)
  })

  it.each([
    ['not JSON', 'hello', strings.backupNotJson],
    ['the wrong format', JSON.stringify({ hello: 1 }), strings.backupWrongFormat],
    ['a newer version', JSON.stringify({ app: 'japanese-dictionary-lists', version: 99, lists: [] }), strings.backupNewerVersion],
    ['malformed lists', JSON.stringify({ app: 'japanese-dictionary-lists', version: 1, lists: [{ id: 1 }] }), strings.backupWrongFormat],
  ])('refuses %s with a reason and leaves the lists unchanged', async (_n, text, reason) => {
    await seed([mixed[0]])
    const user = userEvent.setup()
    renderLists()
    await screen.findByText('Verbs')
    await restoreFrom(user, text)
    expect(await screen.findByRole('alert')).toHaveTextContent(reason)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect((await getLists()).map((l) => l.name)).toEqual(['Verbs'])
  })
})
