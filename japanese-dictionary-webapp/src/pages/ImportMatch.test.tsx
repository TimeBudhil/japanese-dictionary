import { afterEach, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { strings } from '../strings'
import { getLists } from '../lists/store'
import { matchRows } from '../lists/importMatch'
import { exportedMixedRows, hundredKnownRows, messyRows } from '../test/fixtures'
import { inFlight, server } from '../test/server'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function seedEmpty() {
  const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
  await db.put('lists', { id: 'a', name: 'Study', entries: [], createdAt: 0 })
  db.close()
}

const served = (body: { header: string[]; rows: object[] }) => server.use(http.post(`${API_BASE}/api/v1/lists/import`, () => HttpResponse.json(body)))

let requests: string[]
beforeEach(() => {
  inFlight.now = 0
  inFlight.peak = 0
  requests = []
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url)
    requests.push(`${request.method} ${url.pathname}${url.search}`)
  })
})
afterEach(() => server.events.removeAllListeners())

async function importFile(name: string) {
  await seedEmpty()
  const user = userEvent.setup({ applyAccept: false })
  const view = renderAt('/lists/a')
  await screen.findByText(strings.entryCount(0))
  await user.upload(screen.getByLabelText(strings.importFileLabel), new File(['x'], name, { type: 'text/csv' }))
  return { user, ...view }
}

const newList = async () => (await getLists()).find((l) => l.id !== 'a')

describe('import matching and list creation (R19.1, D176)', () => {
  it('a file of 100 known words makes a list of 100 entries, 4 requests at a time at most', async () => {
    served({ header: [], rows: hundredKnownRows })
    const { container } = await importFile('words.csv')
    await screen.findByText(strings.entryCount(100), {}, { timeout: 4000 })
    const list = await newList()
    expect(list?.name).toBe('words')
    expect(list?.entries).toHaveLength(100)
    expect(list?.entries[0]).toEqual({ type: 'vocabulary', id: '2000001' })
    expect(list?.entries[99]).toEqual({ type: 'vocabulary', id: '2000100' })
    expect(inFlight.peak).toBeGreaterThan(1)
    expect(inFlight.peak).toBeLessThanOrEqual(4)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('rows with type and id columns match exactly, in file order, with no search', async () => {
    served(exportedMixedRows)
    await importFile('Study.csv')
    await screen.findByText(strings.entryCount(4))
    expect((await newList())?.entries).toEqual([
      { type: 'vocabulary', id: '1358280' },
      { type: 'kanji', id: '猫' },
      { type: 'name', id: '5002725' },
      { type: 'sentence', id: '193344' },
    ])
    expect(requests.some((r) => r.includes('q='))).toBe(false)
    expect(requests.some((r) => r.includes('/api/v1/search'))).toBe(false)
  })

  it('shows progress while matching and a summary of the rows left out', async () => {
    served(messyRows)
    await importFile('messy.csv')
    expect(await screen.findByText(strings.importDone(2, 3))).toBeInTheDocument()
    expect((await newList())?.entries).toEqual([
      { type: 'vocabulary', id: '2000001' },
      { type: 'kanji', id: '猫' },
    ])
  })

  it('shows a progress bar and cancelling stops the lookups and makes no list', async () => {
    served({ header: [], rows: hundredKnownRows })
    const { user } = await importFile('words.csv')
    const bar = await screen.findByRole('progressbar', { name: strings.importProgressLabel })
    expect(bar).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.cancel }))
    expect(await screen.findByText(strings.importCancelled)).toBeInTheDocument()
    // Lookups already sent finish on their own; once none is in flight, no new one may start.
    await waitFor(() => expect(inFlight.now).toBe(0))
    const seen = requests.length
    await fetch(`${API_BASE}/api/v1/vocabulary/1358280`)
    expect(requests.length).toBe(seen + 1)
    expect(requests.filter((r) => r.includes('q=')).length).toBeLessThan(100)
    expect(await newList()).toBeUndefined()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('a file where nothing matches makes no list and says so', async () => {
    served({ header: [], rows: [{ line: 1, cells: ['存在しない'] }] })
    await importFile('none.csv')
    expect(await screen.findByText(strings.importNothingMatched)).toBeInTheDocument()
    expect(await newList()).toBeUndefined()
  })
})

describe('matchRows (the shape task 23 reports from)', () => {
  it('collects unmatched and ambiguous rows with their line numbers', async () => {
    const result = await matchRows(messyRows)
    expect(result.entries).toHaveLength(2)
    expect(result.issues).toEqual([
      { line: 2, cells: ['存在しない'], reason: 'none' },
      { line: 3, cells: ['はし'], reason: 'ambiguous' },
      { line: 5, cells: ['食べ'], reason: 'none' },
    ])
  })
})
