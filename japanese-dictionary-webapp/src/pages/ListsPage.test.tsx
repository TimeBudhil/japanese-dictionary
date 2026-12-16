import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { strings } from '../strings'
import { server } from '../test/server'

function renderLists() {
  return render(
    <MemoryRouter initialEntries={['/lists']}>
      <App />
    </MemoryRouter>,
  )
}

async function seed(lists: { id: string; name: string; entries: { type: string; id: string }[] }[]) {
  const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
  for (const l of lists) await db.put('lists', { ...l, createdAt: 0 })
  db.close()
}

async function createList(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(screen.getByLabelText(strings.newListName), name)
  await user.click(screen.getByRole('button', { name: strings.createList }))
}

describe('Lists page', () => {
  it('links to the premade catalogue, in the empty state too, and the link opens it (R36.1)', async () => {
    const user = userEvent.setup()
    renderLists()
    await screen.findByText(strings.noLists)
    await user.click(screen.getByRole('link', { name: strings.browsePremade }))
    expect(await screen.findByRole('link', { name: 'JLPT N5 words' })).toHaveAttribute('href', '/premade/jlpt-n5')
  })

  it('explains how to make a list when there are none, and has no axe violations', async () => {
    const { container } = renderLists()
    expect(await screen.findByText(strings.noLists)).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('creates a list that is still there after a reload', async () => {
    const user = userEvent.setup()
    const first = renderLists()
    await screen.findByText(strings.noLists)
    await createList(user, 'Verbs')
    expect(await screen.findByText('Verbs')).toBeInTheDocument()
    expect(screen.queryByText(strings.noLists)).not.toBeInTheDocument()
    first.unmount()
    renderLists()
    expect(await screen.findByText('Verbs')).toBeInTheDocument()
  })

  it('a renamed list keeps its entries after a reload (R17.1)', async () => {
    await seed([{ id: 'a', name: 'Old', entries: [{ type: 'vocabulary', id: '1358280' }, { type: 'kanji', id: '食' }] }])
    const user = userEvent.setup()
    const first = renderLists()
    await user.click(await screen.findByRole('button', { name: strings.renameList('Old') }))
    const input = screen.getByLabelText(strings.listNameLabel)
    await user.clear(input)
    await user.type(input, 'New')
    await user.click(screen.getByRole('button', { name: strings.saveListName }))
    expect(await screen.findByText('New')).toBeInTheDocument()
    first.unmount()
    renderLists()
    const item = (await screen.findByText('New')).closest('li') as HTMLElement
    expect(within(item).getByText(strings.entryCount(2))).toBeInTheDocument()
  })

  it('asks before deleting, and cancelling keeps the list', async () => {
    await seed([{ id: 'a', name: 'Keep', entries: [] }])
    const user = userEvent.setup()
    renderLists()
    await user.click(await screen.findByRole('button', { name: strings.deleteList('Keep') }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.cancel }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText('Keep')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.deleteList('Keep') }))
    await user.click(screen.getByRole('button', { name: strings.confirmDelete }))
    expect(await screen.findByText(strings.noLists)).toBeInTheDocument()
  })

  it('refuses a 101st list with a message', async () => {
    await seed(Array.from({ length: 100 }, (_, i) => ({ id: `l${i}`, name: `List ${i}`, entries: [] })))
    const user = userEvent.setup()
    renderLists()
    await screen.findByText('List 99')
    await createList(user, 'One too many')
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.listLimitReached)
    expect(screen.queryByText('One too many')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem').length).toBe(100)
  })

  it('makes no request to the services to create, rename or delete (R17.3)', async () => {
    const seen: string[] = []
    server.events.on('request:start', ({ request }) => void seen.push(request.url))
    const user = userEvent.setup()
    renderLists()
    await screen.findByText(strings.noLists)
    await createList(user, 'Private')
    await user.click(await screen.findByRole('button', { name: strings.renameList('Private') }))
    await user.type(screen.getByLabelText(strings.listNameLabel), 'x')
    await user.click(screen.getByRole('button', { name: strings.saveListName }))
    await user.click(await screen.findByRole('button', { name: strings.deleteList('Privatex') }))
    await user.click(screen.getByRole('button', { name: strings.confirmDelete }))
    await screen.findByText(strings.noLists)
    expect(seen).toEqual([])
    server.events.removeAllListeners()
  })
})
