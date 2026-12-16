import { afterEach, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { strings } from '../strings'
import { OFFERED_FIELDS } from '../lists/exportFields'
import { exportRequests, importRequests, server } from '../test/server'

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

  it('has no add-entry form: entries are added from the detail pages', async () => {
    await seed('a', mixed)
    renderAt('/lists/a')
    await screen.findAllByRole('listitem')
    expect(screen.queryByRole('button', { name: 'Add entry' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Entry id')).not.toBeInTheDocument()
  })

  it('removing an entry removes it', async () => {
    await seed('a', mixed)
    const user = userEvent.setup()
    renderAt('/lists/a')
    await screen.findAllByRole('listitem')
    await user.click(screen.getByRole('button', { name: strings.removeEntry('猫') }))
    await screen.findByText(strings.entryCount(3))
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByText('cat')).not.toBeInTheDocument()
  })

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

  describe('export (R18.2, D171)', () => {
    let saved: { name: string; blob: Blob; at: number }[]

    beforeEach(() => {
      saved = []
      exportRequests.length = 0
      const blobs = new Map<string, Blob>()
      let n = 0
      URL.createObjectURL = (blob: Blob | MediaSource) => {
        const url = `blob:test/${n++}`
        blobs.set(url, blob as Blob)
        return url
      }
      URL.revokeObjectURL = () => undefined
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        saved.push({ name: this.download, blob: blobs.get(this.href)!, at: performance.now() })
      })
    })
    afterEach(() => vi.restoreAllMocks())
    beforeEach(() => localStorage.clear())

    const pick = (user: ReturnType<typeof userEvent.setup>, type: string, field: string, side: string) =>
      user.selectOptions(screen.getByLabelText(strings.fieldSide(strings.entryTypes[type as keyof typeof strings.entryTypes], strings.exportFields[field])), side)

    it('shows the offered fields for each entry type of a mixed list (R18.1, F2.3)', async () => {
      await seed('a', mixed)
      const { container } = renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      for (const [type, offered] of Object.entries(OFFERED_FIELDS)) {
        const group = screen.getByRole('group', { name: strings.exportFieldsFor(strings.entryTypes[type as keyof typeof strings.entryTypes]) })
        expect(within(group).getAllByRole('combobox')).toHaveLength(offered.length)
      }
      expect(await axe(container)).toHaveNoViolations()
    })

    it('the chosen fields are what is exported, front before back, and survive a reload (R18.1, R18.2)', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      const first = renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      for (const f of ['furigana', 'readings', 'pos', 'common']) await pick(user, 'vocabulary', f, 'off')
      await pick(user, 'vocabulary', 'meanings', 'front')
      await pick(user, 'vocabulary', 'word', 'back')
      first.unmount()

      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      expect(screen.getByLabelText('Word: Meanings')).toHaveValue('front')
      expect(screen.getByLabelText('Word: Furigana')).toHaveValue('off')
      await user.click(screen.getByRole('button', { name: strings.exportCsv }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(exportRequests[0].fields.vocabulary).toEqual(['meanings', 'word'])
      expect(exportRequests[0].fields.kanji).toHaveLength(OFFERED_FIELDS.kanji.length)
    })

    it('with no field picked, export is disabled and a hint says why', async () => {
      await seed('a', [{ type: 'sentence', id: '193344' }])
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      for (const f of OFFERED_FIELDS.sentence) await pick(user, 'sentence', f, 'off')
      expect(screen.getByText(strings.exportNoFields)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: strings.exportCsv })).toBeDisabled()
      expect(screen.getByRole('button', { name: strings.exportTsv })).toBeDisabled()
      await pick(user, 'sentence', 'english', 'back')
      expect(screen.queryByText(strings.exportNoFields)).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: strings.exportCsv })).toBeEnabled()
    })

    it('an empty list says there is nothing to export and offers no download', async () => {
      await seed('a', [])
      renderAt('/lists/a')
      expect(await screen.findByText(strings.exportEmpty)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: strings.exportCsv })).not.toBeInTheDocument()
      expect(exportRequests).toHaveLength(0)
    })

    it('the Export button posts the list and every offered field per type, and saves the returned CSV (F2.4)', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      const { container } = renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      await user.click(screen.getByRole('button', { name: strings.exportCsv }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(exportRequests).toHaveLength(1)
      expect(exportRequests[0].entries).toEqual(mixed)
      for (const [type, offered] of Object.entries(OFFERED_FIELDS)) {
        expect([...exportRequests[0].fields[type]].sort()).toEqual([...offered].sort())
      }
      expect(saved[0].name).toBe('Study.csv')
      const bytes = new Uint8Array(await saved[0].blob.arrayBuffer())
      expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
      expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toBe('\uFEFFtype,id,word\r\nvocabulary,1358280,食べる\r\n')
      expect(await axe(container)).toHaveNoViolations()
    })

    it('a TSV export asks for tsv and is saved as .tsv', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      await user.click(screen.getByRole('button', { name: strings.exportTsv }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(exportRequests[0].format).toBe('tsv')
      expect(saved[0].name).toBe('Study.tsv')
    })

    it('an Anki export sends the front and back fields apart and is saved as .apkg (R18.1)', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      for (const f of ['furigana', 'readings', 'pos', 'common']) await pick(user, 'vocabulary', f, 'off')
      await pick(user, 'vocabulary', 'word', 'front')
      await pick(user, 'vocabulary', 'meanings', 'back')
      await user.click(screen.getByRole('button', { name: strings.exportAnki }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(exportRequests[0].format).toBe('apkg')
      expect(exportRequests[0].entries).toEqual(mixed)
      expect(exportRequests[0].fields.vocabulary).toEqual(['word', 'meanings'])
      expect(exportRequests[0].backFields?.vocabulary).toEqual(['meanings'])
      expect(exportRequests[0].fields.sentence).toEqual(['japanese', 'furigana', 'english'])
      expect(exportRequests[0].backFields?.sentence).toEqual(['furigana', 'english'])
      expect(saved[0].name).toBe('Study.apkg')
    })

    it('Anki export is disabled with a hint while an entry type has no front field, but CSV is not', async () => {
      await seed('a', [{ type: 'sentence', id: '193344' }])
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      await pick(user, 'sentence', 'japanese', 'back')
      expect(screen.getByRole('button', { name: strings.exportAnki })).toBeDisabled()
      expect(screen.getByText(strings.exportNoFront)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: strings.exportCsv })).toBeEnabled()
    })

    it('a type whose fields are all Off is left out of the Anki export, which stays enabled (R18.1)', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      for (const f of OFFERED_FIELDS.vocabulary) await pick(user, 'vocabulary', f, 'off')
      expect(screen.getByRole('button', { name: strings.exportAnki })).toBeEnabled()
      expect(screen.queryByText(strings.exportNoFront)).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: strings.exportAnki }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(exportRequests[0].entries).toEqual(mixed.filter((e) => e.type !== 'vocabulary'))
      expect(Object.keys(exportRequests[0].fields).sort()).toEqual(['kanji', 'name', 'sentence'])
      expect(Object.keys(exportRequests[0].backFields ?? {}).sort()).toEqual(['kanji', 'name', 'sentence'])
    })

    it('a type with no front field is also left out of the Anki export while another type has one', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      await pick(user, 'sentence', 'japanese', 'back')
      expect(screen.getByRole('button', { name: strings.exportAnki })).toBeEnabled()
      await user.click(screen.getByRole('button', { name: strings.exportAnki }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(exportRequests[0].entries.map((e: Entry) => e.type)).toEqual(['vocabulary', 'kanji', 'name'])
      expect(exportRequests[0].fields.sentence).toBeUndefined()
    })

    it('Anki export is disabled when every type in the list is all Off', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      for (const [type, offered] of Object.entries(OFFERED_FIELDS)) for (const f of offered) await pick(user, type, f, 'off')
      expect(screen.getByRole('button', { name: strings.exportAnki })).toBeDisabled()
    })

    it('a CSV export leaves out a type whose fields are all Off, so the request is valid', async () => {
      await seed('a', mixed)
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      for (const f of OFFERED_FIELDS.kanji) await pick(user, 'kanji', f, 'off')
      await user.click(screen.getByRole('button', { name: strings.exportCsv }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(exportRequests[0].entries).toEqual(mixed.filter((e) => e.type !== 'kanji'))
      expect(exportRequests[0].fields.kanji).toBeUndefined()
    })

    it('a failed export shows an error and saves nothing', async () => {
      server.use(http.post(`${API_BASE}/api/v1/lists/export`, () => HttpResponse.json({ status: 400 }, { status: 400 })))
      await seed('a', mixed)
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findAllByRole('listitem')
      await user.click(screen.getByRole('button', { name: strings.exportCsv }))
      expect(await screen.findByRole('alert')).toHaveTextContent(strings.exportFailed)
      expect(saved).toHaveLength(0)
    })

    it('a 1,000-entry list is downloaded in under 10 seconds from the click (N4.4)', async () => {
      await seed('a', Array.from({ length: 1000 }, (_, i) => ({ type: 'vocabulary', id: String(1_000_000 + i) })))
      const user = userEvent.setup()
      renderAt('/lists/a')
      await screen.findByText(strings.entryCount(1000))
      const start = performance.now()
      await user.click(screen.getByRole('button', { name: strings.exportCsv }))
      await waitFor(() => expect(saved).toHaveLength(1))
      expect(saved[0].at - start).toBeLessThan(10_000)
      expect(exportRequests[0].entries).toHaveLength(1000)
      expect((await saved[0].blob.text()).split('\r\n')).toHaveLength(1002)
    })
  })
})

describe('import file read and pre-checks (R19.1, R19.3, R23.3, D168, D171)', () => {
  let requests: string[]

  beforeEach(() => {
    importRequests.length = 0
    requests = []
    server.events.on('request:start', ({ request }) => void requests.push(`${request.method} ${new URL(request.url).pathname}`))
  })
  afterEach(() => {
    server.events.removeAllListeners()
    vi.restoreAllMocks()
  })

  async function pick(file: File) {
    await seed('a', mixed)
    const user = userEvent.setup({ applyAccept: false })
    const view = renderAt('/lists/a')
    await screen.findAllByRole('listitem')
    requests.length = 0
    await user.upload(screen.getByLabelText(strings.importFileLabel), file)
    return view
  }

  it('the Import button opens the file picker', async () => {
    await seed('a', mixed)
    const click = vi.spyOn(HTMLInputElement.prototype, 'click')
    const user = userEvent.setup()
    renderAt('/lists/a')
    await screen.findAllByRole('listitem')
    await user.click(screen.getByRole('button', { name: strings.importButton }))
    expect(click.mock.contexts.some((el) => (el as HTMLInputElement).type === 'file')).toBe(true)
  })

  it('reads a CSV through the import endpoint, then matches its rows', async () => {
    const { container } = await pick(new File(['食べる,to eat\n飲む,to drink\n'], 'words.csv', { type: 'text/csv' }))
    expect(await screen.findByText(strings.importDone(1, 1))).toBeInTheDocument()
    expect(requests[0]).toBe('POST /api/v1/lists/import')
    expect(importRequests).toEqual(['words.csv'])
    expect(await axe(container)).toHaveNoViolations()
  })

  it('a 60 MB file shows a reason and makes no API calls (R19.3)', async () => {
    await pick(new File([new Uint8Array(60 * 1024 * 1024)], 'big.csv', { type: 'text/csv' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.importTooBig)
    expect(requests).toEqual([])
  })

  it('a file of the wrong format shows a reason and makes no API calls', async () => {
    await pick(new File(['%PDF'], 'words.pdf', { type: 'application/pdf' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.importWrongFormat)
    expect(requests).toEqual([])
  })

  it('a file over 50,000 rows shows a reason and makes no lookup calls', async () => {
    const rows = Array.from({ length: 50_001 }, (_, i) => ({ line: i + 1, cells: [`w${i}`] }))
    server.use(http.post(`${API_BASE}/api/v1/lists/import`, () => HttpResponse.json({ header: [], rows })))
    await pick(new File(['x'], 'many.csv', { type: 'text/csv' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.importTooManyRows)
    expect(requests).toEqual(['POST /api/v1/lists/import'])
  })

  it('a malformed file shows the services reason and makes no lookup calls', async () => {
    server.use(
      http.post(`${API_BASE}/api/v1/lists/import`, () =>
        HttpResponse.json({ status: 400, title: 'Bad Request', detail: 'The file has a quoted cell that is never closed.' }, { status: 400 }),
      ),
    )
    await pick(new File(['a,"b'], 'bad.csv', { type: 'text/csv' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The file has a quoted cell that is never closed.')
    expect(requests).toEqual(['POST /api/v1/lists/import'])
  })
})
