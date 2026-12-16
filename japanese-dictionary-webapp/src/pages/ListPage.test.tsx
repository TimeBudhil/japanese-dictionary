import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { strings } from '../strings'
import { server } from '../test/server'

type Entry = { type: string; id: string }

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function seed(id: string, entries: Entry[]) {
  const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
  await db.put('lists', { id, name: 'Study', entries, createdAt: 0 })
  db.close()
}

const mixed: Entry[] = [
  { type: 'vocabulary', id: '1358280' },
  { type: 'kanji', id: '猫' },
  { type: 'name', id: '5002725' },
  { type: 'sentence', id: '193344' },
]

async function addEntry(user: ReturnType<typeof userEvent.setup>, type: string, id: string) {
  await user.selectOptions(screen.getByLabelText(strings.entryTypeLabel), type)
  await user.clear(screen.getByLabelText(strings.entryIdLabel))
  await user.type(screen.getByLabelText(strings.entryIdLabel), id)
  await user.click(screen.getByRole('button', { name: strings.addEntry }))
}

describe('list page', () => {
  it('shows a mixed list in the order added, each entry once, with no axe violations (R17.2)', async () => {
    await seed('a', mixed)
    const { container } = renderAt('/lists/a')
    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(within(items[0]).getByRole('link')).toHaveAttribute('href', '/word/1358280')
    expect(within(items[0]).getByText('食べる')).toBeInTheDocument()
    expect(within(items[1]).getByRole('link')).toHaveAttribute('href', '/kanji/%E7%8C%AB')
    expect(within(items[1]).getByText('cat')).toBeInTheDocument()
    expect(within(items[2]).getByRole('link')).toHaveAttribute('href', '/name/5002725')
    expect(within(items[3]).getByRole('link')).toHaveAttribute('href', '/sentence/193344')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('removing an entry removes it, and re-adding an existing entry changes nothing', async () => {
    await seed('a', mixed)
    const user = userEvent.setup()
    renderAt('/lists/a')
    await screen.findAllByRole('listitem')
    await addEntry(user, 'kanji', '猫')
    expect(await screen.findByText(strings.entryAlreadyInList)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
    await user.click(screen.getByRole('button', { name: strings.removeEntry('猫') }))
    await screen.findByText(strings.entryCount(3))
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByText('cat')).not.toBeInTheDocument()
  })

  it('adding the 50,001st entry shows a message and leaves the list unchanged (R17.5)', async () => {
    const entries = Array.from({ length: 50_000 }, (_, i) => ({ type: 'vocabulary', id: String(2_000_000 + i) }))
    await seed('a', entries)
    const user = userEvent.setup()
    renderAt('/lists/a')
    await screen.findByText(strings.entryCount(50_000))
    await addEntry(user, 'vocabulary', '1358280')
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.entryLimitReached)
    expect(screen.getByText(strings.entryCount(50_000))).toBeInTheDocument()
  }, 60_000)

  it('shows 50 entries a page and the next page continues in order', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/vocabulary`, ({ request }) => {
        const ids = new URL(request.url).searchParams.get('ids')?.split(',') ?? []
        return HttpResponse.json(
          ids.map((id) => ({ entSeq: Number(id), common: false, kanji: [`語${id}`], readings: ['ご'], senses: [{ glosses: [`gloss ${id}`], partsOfSpeech: [], miscTags: [] }] })),
        )
      }),
    )
    await seed('a', Array.from({ length: 120 }, (_, i) => ({ type: 'vocabulary', id: String(i + 1) })))
    const user = userEvent.setup()
    renderAt('/lists/a')
    let items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(50)
    expect(within(items[0]).getByText('語1')).toBeInTheDocument()
    expect(within(items[49]).getByText('語50')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.nextPage }))
    await screen.findByText('語51')
    items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(50)
    expect(within(items[0]).getByText('語51')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.nextPage }))
    await screen.findByText('語101')
    expect(screen.getAllByRole('listitem')).toHaveLength(20)
  })

  it('a retired entry still opens its detail (R17.4)', async () => {
    await seed('a', [{ type: 'vocabulary', id: '1000040' }])
    const user = userEvent.setup()
    renderAt('/lists/a')
    const link = await screen.findByRole('link', { name: /廃語/ })
    expect(screen.getByText('obsolete word')).toBeInTheDocument()
    await user.click(link)
    expect(await screen.findByRole('heading', { name: /廃語/ })).toBeInTheDocument()
  })

  it('an unknown entry shows as unavailable and the rest of the page renders', async () => {
    await seed('a', [
      { type: 'vocabulary', id: '9999999' },
      { type: 'vocabulary', id: '1358280' },
    ])
    renderAt('/lists/a')
    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText(strings.entryUnavailable)).toBeInTheDocument()
    expect(within(items[1]).getByText('食べる')).toBeInTheDocument()
  })

  it('says so for a list that does not exist', async () => {
    renderAt('/lists/nope')
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.listNotFound)
  })
})
