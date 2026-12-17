import { readFileSync } from 'node:fs'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { searchRequests, server } from '../test/server'

const radicalRequests: URL[] = []

function kanji(character: string, strokeCount: number) {
  return { character, onyomi: [], kunyomi: [], meanings: [], strokeCount, grade: null, joyo: true, frequency: null }
}

beforeEach(() => {
  searchRequests.length = 0
  radicalRequests.length = 0
  server.use(
    http.get(`${API_BASE}/api/v1/radicals`, () =>
      HttpResponse.json([
        { strokeCount: 2, radicals: [{ character: '化', kanjiCount: 40 }] },
        { strokeCount: 4, radicals: [{ character: '木', kanjiCount: 300 }] },
      ]),
    ),
    http.get(`${API_BASE}/api/v1/kanji`, ({ request }) => {
      const url = new URL(request.url)
      radicalRequests.push(url)
      const picked = url.searchParams.getAll('radicals')
      const content = picked.length === 2 ? [kanji('休', 6), kanji('体', 7)] : [kanji('化', 2)]
      return HttpResponse.json({
        content,
        page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
      })
    }),
  )
})

function renderApp() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
}

async function openAndPick(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Radical picker' }))
  const group = await screen.findByRole('group', { name: '2 strokes' })
  await user.click(within(group).getByRole('button', { name: '亻 (person)' }))
  await user.click(within(await screen.findByRole('group', { name: '4 strokes' })).getByRole('button', { name: '木' }))
}

const manyKanji = Array.from({ length: 230 }, (_, i) => kanji(String.fromCodePoint(0x4e00 + i), 3))

function useRadicalPages() {
  server.use(
    http.get(`${API_BASE}/api/v1/radicals`, () =>
      HttpResponse.json([
        { strokeCount: 2, radicals: [{ character: '化', kanjiCount: 40 }] },
        { strokeCount: 4, radicals: [{ character: '木', kanjiCount: 300 }] },
        { strokeCount: 8, radicals: [{ character: '空', kanjiCount: 0 }] },
      ]),
    ),
    http.get(`${API_BASE}/api/v1/kanji`, ({ request }) => {
      const url = new URL(request.url)
      radicalRequests.push(url)
      const size = Number(url.searchParams.get('size') ?? 20)
      const page = Number(url.searchParams.get('page') ?? 0)
      const picked = url.searchParams.getAll('radicals')
      const strokes = url.searchParams.get('strokes')
      let all = manyKanji
      if (picked.includes('木')) all = [kanji('休', 6), kanji('体', 7)]
      if (picked.includes('空')) all = []
      if (strokes) all = all.filter((k) => k.strokeCount === Number(strokes))
      return HttpResponse.json({
        content: all.slice(page * size, (page + 1) * size),
        page: { size, number: page, totalElements: all.length, totalPages: Math.ceil(all.length / size) },
      })
    }),
  )
}

async function pick(user: ReturnType<typeof userEvent.setup>, radical: string) {
  await user.click(await screen.findByRole('button', { name: radical }))
}

describe('radical picker paging and stroke groups (R39.1, R39.2)', () => {
  it('loads 100 at a time, More appends, and More is gone on the last page', async () => {
    useRadicalPages()
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    await pick(user, '亻 (person)')
    const list = await screen.findByRole('list', { name: 'Matching kanji' })
    expect(radicalRequests.at(-1)?.searchParams.get('size')).toBe('100')
    expect(within(list).getAllByRole('listitem').filter((li) => li.querySelector('[lang=ja]'))).toHaveLength(100)
    await user.click(screen.getByRole('button', { name: 'More' }))
    await waitFor(() => expect(within(list).getAllByRole('listitem').filter((li) => li.querySelector('[lang=ja]'))).toHaveLength(200))
    expect(radicalRequests.at(-1)?.searchParams.get('page')).toBe('1')
    await user.click(screen.getByRole('button', { name: 'More' }))
    await waitFor(() => expect(within(list).getAllByRole('listitem').filter((li) => li.querySelector('[lang=ja]'))).toHaveLength(230))
    expect(screen.queryByRole('button', { name: 'More' })).not.toBeInTheDocument()
  })

  it('groups under stroke headings; a heading sets strokes= and a second click clears it', async () => {
    useRadicalPages()
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    await pick(user, '亻 (person)')
    await pick(user, '木')
    const list = await screen.findByRole('list', { name: 'Matching kanji' })
    const six = within(list).getByRole('button', { name: '6 strokes' })
    expect(six).toHaveClass('btn-text')
    await user.click(within(list).getByRole('button', { name: '7 strokes' }))
    await waitFor(() => expect(radicalRequests.at(-1)?.searchParams.get('strokes')).toBe('7'))
    await user.click(await screen.findByRole('button', { name: '7 strokes' }))
    await waitFor(() => expect(radicalRequests.at(-1)?.searchParams.get('strokes')).toBeNull())
  })

  it('resets paging and the stroke filter when the selection changes', async () => {
    useRadicalPages()
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    await pick(user, '亻 (person)')
    await user.click(await screen.findByRole('button', { name: '3 strokes' }))
    await waitFor(() => expect(radicalRequests.at(-1)?.searchParams.get('strokes')).toBe('3'))
    await user.click(await screen.findByRole('button', { name: 'More' }))
    await pick(user, '木')
    await waitFor(() => expect(radicalRequests.at(-1)?.searchParams.getAll('radicals')).toEqual(['化', '木']))
    expect(radicalRequests.at(-1)?.searchParams.get('strokes')).toBeNull()
    expect(radicalRequests.at(-1)?.searchParams.get('page')).toBe('0')
  })

  it('shows no matches area with nothing selected and "no matches" for an empty result', async () => {
    useRadicalPages()
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    await screen.findByRole('button', { name: '亻 (person)' })
    expect(screen.queryByRole('list', { name: 'Matching kanji' })).not.toBeInTheDocument()
    expect(screen.queryByText(/No kanji contain/)).not.toBeInTheDocument()
    await pick(user, '亻 (person)')
    await screen.findByRole('list', { name: 'Matching kanji' })
    await pick(user, '亻 (person)')
    expect(screen.queryByRole('list', { name: 'Matching kanji' })).not.toBeInTheDocument()
    await pick(user, '空')
    expect(await screen.findByText('No kanji contain all the picked radicals.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Matching kanji' })).not.toBeInTheDocument()
  })
})

describe('real radical forms (R39.5, D211)', () => {
  it('shows 亻 in the 2-stroke row, not 化, named with its meaning', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    const group = await screen.findByRole('group', { name: '2 strokes' })
    const cell = within(group).getByRole('button', { name: '亻 (person)' })
    expect(cell).toHaveTextContent('亻')
    expect(group).not.toHaveTextContent('化')
  })

  it('sends the stand-in when 亻 and 木 are picked and shows 休 and 体', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAndPick(user)
    expect(await screen.findByRole('button', { name: '休' })).toBeInTheDocument()
    expect(radicalRequests.at(-1)?.searchParams.getAll('radicals')).toEqual(['化', '木'])
  })

  it('shows a radical that is not in the map unchanged', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    const cell = await screen.findByRole('button', { name: '木' })
    expect(cell).toHaveTextContent('木')
  })
})

describe('radical picker (R21.1)', () => {
  it('lists radicals grouped by stroke count and shows 休 and 体 for 化 + 木', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAndPick(user)
    const results = await screen.findByRole('list', { name: 'Matching kanji' })
    const items = within(results).getAllByRole('button').map((b) => b.textContent)
    expect(items).toEqual(['6 strokes', '休', '7 strokes', '体'])
    expect(radicalRequests.at(-1)?.searchParams.getAll('radicals')).toEqual(['化', '木'])
  })

  it('puts a clicked kanji in the search box without searching', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAndPick(user)
    await user.click(await screen.findByRole('button', { name: '休' }))
    expect(screen.getByRole('searchbox')).toHaveValue('休')
    expect(searchRequests).toHaveLength(0)
  })

  it('works by keyboard and has no axe violations', async () => {
    const user = userEvent.setup()
    const { container } = renderApp()
    screen.getByRole('button', { name: 'Radical picker' }).focus()
    await user.keyboard('{Enter}')
    const radical = await screen.findByRole('button', { name: '亻 (person)' })
    radical.focus()
    await user.keyboard('{Enter}')
    expect(radical).toHaveAttribute('aria-pressed', 'true')
    expect(await axe(container)).toHaveNoViolations()
  })
})

const pickerCss = readFileSync('src/pages/RadicalPicker.css', 'utf8')
const popoverCss = readFileSync('src/pages/ToolPopover.css', 'utf8')
const tokensCss = readFileSync('src/tokens.css', 'utf8')

describe('wide radical picker layout (R39.4, D206)', () => {
  it('puts the matches above the radicals, one row element per stroke count, number first', async () => {
    useRadicalPages()
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    await pick(user, '亻 (person)')
    await pick(user, '木')
    const matches = await screen.findByRole('list', { name: 'Matching kanji' })
    const rows = screen.getAllByRole('group')
    expect(rows).toHaveLength(3)
    for (const row of rows) {
      expect(row.firstElementChild?.textContent).toMatch(/^\d+$/)
      expect(row.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    }
    const area = rows[0].parentElement as HTMLElement
    expect(rows.every((r) => r.parentElement === area)).toBe(true)
    expect(matches.closest('.radical-matches')).not.toBe(area)
    expect(matches.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(matches.closest('.radical-matches')?.contains(area)).toBe(false)
  })

  it('makes the matches and the radicals separate scroll containers with token sizes', () => {
    expect(pickerCss).toMatch(/\.radical-matches\s*{[^}]*max-height:\s*var\(--radical-matches-max-height\)[^}]*overflow-y:\s*auto/s)
    expect(pickerCss).toMatch(/\.radical-groups\s*{[^}]*max-height:\s*var\(--radical-groups-max-height\)[^}]*overflow-y:\s*auto/s)
    expect(pickerCss).toMatch(/grid-template-columns:\s*repeat\(auto-fill,\s*var\(--radical-cell-size\)\)/)
    expect(pickerCss).toMatch(/\.radical-cell\s*{[^}]*width:\s*var\(--radical-cell-size\)/s)
  })

  it('widens the radicals popover only, from 960 px, to a token of about 670 px', () => {
    expect(tokensCss).toMatch(/--popover-width-radicals:\s*670px/)
    expect(popoverCss).toMatch(/@media \(min-width: 960px\)\s*{[^}]*:has\(\.radical-picker\)[^}]*width:\s*var\(--popover-width-radicals\)/s)
  })
})

describe('radical grey-out (R39.3, R40.1, D191)', () => {
  const greyRequests: URL[] = []

  // The API marks 木 and 化 available with 化 selected and 空 (and 口) unavailable.
  function useGreyOut(fail = false) {
    greyRequests.length = 0
    server.use(
      http.get(`${API_BASE}/api/v1/radicals`, ({ request }) => {
        const url = new URL(request.url)
        greyRequests.push(url)
        const selected = url.searchParams.getAll('selected')
        if (fail && selected.length > 0) return new HttpResponse(null, { status: 500 })
        const avail = (c: string) => selected.length === 0 || selected.includes(c) || c === '木'
        return HttpResponse.json([
          { strokeCount: 2, radicals: [{ character: '化', kanjiCount: 40, available: avail('化') }] },
          {
            strokeCount: 4,
            radicals: [
              { character: '木', kanjiCount: 300, available: avail('木') },
              { character: '口', kanjiCount: 200, available: avail('口') },
            ],
          },
          { strokeCount: 8, radicals: [{ character: '空', kanjiCount: 5, available: avail('空') }] },
        ])
      }),
    )
  }

  async function open(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: 'Radical picker' }))
    await screen.findByRole('button', { name: '亻 (person)' })
  }

  it('greys and disables unavailable radicals after picking 化, keeps the selected one enabled, and clearing enables all', async () => {
    useGreyOut()
    const user = userEvent.setup()
    renderApp()
    await open(user)
    for (const name of ['亻 (person)', '木', '口', '空']) expect(screen.getByRole('button', { name })).toBeEnabled()

    await user.click(screen.getByRole('button', { name: '亻 (person)' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '口' })).toBeDisabled())
    expect(screen.getByRole('button', { name: '空' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '木' })).toBeEnabled()
    const person = screen.getByRole('button', { name: '亻 (person)' })
    expect(person).toBeEnabled()

    await user.click(person)
    expect(person).toHaveAttribute('aria-pressed', 'false')
    await waitFor(() => expect(screen.getByRole('button', { name: '口' })).toBeEnabled())
    expect(screen.getByRole('button', { name: '空' })).toBeEnabled()
  })

  it('keeps a selected radical enabled even when the API marks it unavailable', async () => {
    useGreyOut()
    const user = userEvent.setup()
    renderApp()
    await open(user)
    await user.click(screen.getByRole('button', { name: '口' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '亻 (person)' })).toBeDisabled())
    await user.click(screen.getByRole('button', { name: '木' }))
    await waitFor(() => expect(greyRequests.at(-1)?.searchParams.getAll('selected')).toEqual(['口', '木']))
    await waitFor(() => expect(screen.getByRole('button', { name: '空' })).toBeDisabled())
    expect(screen.getByRole('button', { name: '口' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '口' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('sends one radicals request per selection change with selected= as the stand-ins', async () => {
    useGreyOut()
    const user = userEvent.setup()
    renderApp()
    await open(user)
    expect(greyRequests).toHaveLength(1)
    expect(greyRequests[0].searchParams.getAll('selected')).toEqual([])
    await user.click(screen.getByRole('button', { name: '亻 (person)' }))
    await waitFor(() => expect(greyRequests).toHaveLength(2))
    expect(greyRequests[1].searchParams.getAll('selected')).toEqual(['化'])
    await user.click(screen.getByRole('button', { name: '木' }))
    await waitFor(() => expect(greyRequests).toHaveLength(3))
    expect(greyRequests[2].searchParams.getAll('selected')).toEqual(['化', '木'])
    await user.click(screen.getByRole('button', { name: '亻 (person)' }))
    await waitFor(() => expect(greyRequests).toHaveLength(4))
    expect(greyRequests[3].searchParams.getAll('selected')).toEqual(['木'])
  })

  it('greys nothing and keeps working when the grey-out request fails', async () => {
    useGreyOut(true)
    const user = userEvent.setup()
    renderApp()
    await open(user)
    await user.click(screen.getByRole('button', { name: '亻 (person)' }))
    await waitFor(() => expect(greyRequests).toHaveLength(2))
    for (const name of ['亻 (person)', '木', '口', '空']) expect(screen.getByRole('button', { name })).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '木' }))
    expect(screen.getByRole('button', { name: '木' })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByRole('list', { name: 'Matching kanji' })).toBeInTheDocument()
  })
})
