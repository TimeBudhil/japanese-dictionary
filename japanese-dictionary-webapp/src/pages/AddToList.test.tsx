import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { openDB } from 'idb'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { getLists } from '../lists/store'
import { strings } from '../strings'
import { server } from '../test/server'

const nihongo = {
  entSeq: 1464530,
  common: true,
  kanji: ['日本語'],
  readings: ['にほんご'],
  senses: [{ glosses: ['Japanese (language)'], partsOfSpeech: ['n'], miscTags: [] }],
}
const neko = {
  character: '猫', codepoint: '732b', onyomi: ['ビョウ'], kunyomi: ['ねこ'], nanori: [], meanings: ['cat'],
  strokeCount: 3, grade: 8, joyo: true, oldJlpt: null, frequency: null, classicalRadical: 94, radicals: ['犬'],
  strokePaths: ['M1,1 L2,2'],
}
const tanaka = { entSeq: 5000000, kanji: ['田中'], readings: ['たなか'], nameTypes: ['surname'], translations: ['Tanaka'] }

beforeEach(() => {
  server.use(
    http.get(`${API_BASE}/api/v1/vocabulary/1464530`, () => HttpResponse.json(nihongo)),
    http.get(`${API_BASE}/api/v1/vocabulary`, () => HttpResponse.json({ content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } })),
    http.get(`${API_BASE}/api/v1/kanji/%E7%8C%AB`, () => HttpResponse.json(neko)),
    http.get(`${API_BASE}/api/v1/names/5000000`, () => HttpResponse.json(tanaka)),
  )
})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function seed(lists: { id: string; name: string; entries: { type: string; id: string }[] }[]) {
  const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
  for (const l of lists) await db.put('lists', { ...l, createdAt: 0 })
  db.close()
}

const pages = [
  { name: 'word', path: '/word/1464530', type: 'vocabulary', id: '1464530' },
  { name: 'kanji', path: `/kanji/${encodeURIComponent('猫')}`, type: 'kanji', id: '猫' },
  { name: 'name', path: '/name/5000000', type: 'name', id: '5000000' },
  { name: 'sentence', path: '/sentence/170682', type: 'sentence', id: '170682' },
]

async function open(user: ReturnType<typeof userEvent.setup>, path: string) {
  const r = renderAt(path)
  await screen.findAllByRole('heading', { level: 2 })
  await user.click(await screen.findByRole('button', { name: strings.addToList }))
  return r
}

describe('Add to list on detail pages (R23.2)', () => {
  it.each(pages)('saves the $name page entry to the picked list', async ({ path, type, id }) => {
    await seed([
      { id: 'a', name: 'First', entries: [] },
      { id: 'b', name: 'Second', entries: [] },
    ])
    const user = userEvent.setup()
    await open(user, path)
    await user.selectOptions(await screen.findByLabelText(strings.pickList), 'Second')
    await user.click(await screen.findByRole('button', { name: strings.addToThisList }))
    expect(await screen.findByRole('status')).toHaveTextContent(strings.addedToList('Second'))
    const lists = await getLists()
    expect(lists.find((l) => l.id === 'b')?.entries).toEqual([{ type, id }])
    expect(lists.find((l) => l.id === 'a')?.entries).toEqual([])
  })

  it('says so when the entry is already in the list, leaving it once', async () => {
    await seed([{ id: 'a', name: 'First', entries: [{ type: 'vocabulary', id: '1464530' }] }])
    const user = userEvent.setup()
    await open(user, '/word/1464530')
    await user.click(await screen.findByRole('button', { name: strings.addToThisList }))
    expect(await screen.findByRole('status')).toHaveTextContent(strings.entryAlreadyInList)
    expect((await getLists())[0].entries).toHaveLength(1)
  })

  it('creates a new list and saves to it in one step', async () => {
    const user = userEvent.setup()
    await open(user, '/name/5000000')
    await user.type(screen.getByLabelText(strings.newListName), 'Surnames')
    await user.click(screen.getByRole('button', { name: strings.createAndAdd }))
    expect(await screen.findByRole('status')).toHaveTextContent(strings.addedToList('Surnames'))
    const lists = await getLists()
    expect(lists).toHaveLength(1)
    expect(lists[0].name).toBe('Surnames')
    expect(lists[0].entries).toEqual([{ type: 'name', id: '5000000' }])
  })

  it('shows the limit message from the picker when the list is full (50,000 entries)', async () => {
    const entries = Array.from({ length: 50_000 }, (_, i) => ({ type: 'vocabulary', id: String(2_000_000 + i) }))
    await seed([{ id: 'a', name: 'Full', entries }])
    const user = userEvent.setup()
    await open(user, '/word/1464530')
    await user.click(await screen.findByRole('button', { name: strings.addToThisList }))
    expect(await screen.findByText(strings.entryLimitReached)).toHaveAttribute('role', 'alert')
    expect((await getLists())[0].entries).toHaveLength(50_000)
  })

  it('shows the list limit message when creating a 101st list from the picker', async () => {
    await seed(Array.from({ length: 100 }, (_, i) => ({ id: `l${i}`, name: `List ${i}`, entries: [] })))
    const user = userEvent.setup()
    await open(user, '/word/1464530')
    await user.type(screen.getByLabelText(strings.newListName), 'Extra')
    await user.click(screen.getByRole('button', { name: strings.createAndAdd }))
    expect(await screen.findByText(strings.listLimitReached)).toHaveAttribute('role', 'alert')
  })

  it('has no axe violations with the picker open', async () => {
    await seed([{ id: 'a', name: 'First', entries: [] }])
    const user = userEvent.setup()
    const { container } = await open(user, '/word/1464530')
    await screen.findByLabelText(strings.pickList)
    expect(await axe(container)).toHaveNoViolations()
  })
})
