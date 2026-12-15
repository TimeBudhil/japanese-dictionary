import { render, screen, within } from '@testing-library/react'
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
  await user.click(within(group).getByRole('button', { name: '化' }))
  await user.click(within(await screen.findByRole('group', { name: '4 strokes' })).getByRole('button', { name: '木' }))
}

describe('radical picker (R21.1)', () => {
  it('lists radicals grouped by stroke count and shows 休 and 体 for 化 + 木', async () => {
    const user = userEvent.setup()
    renderApp()
    await openAndPick(user)
    const results = await screen.findByRole('list', { name: 'Matching kanji' })
    const items = within(results).getAllByRole('button').map((b) => b.textContent)
    expect(items).toEqual(['休', '体'])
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
    const radical = await screen.findByRole('button', { name: '化' })
    radical.focus()
    await user.keyboard('{Enter}')
    expect(radical).toHaveAttribute('aria-pressed', 'true')
    expect(await axe(container)).toHaveNoViolations()
  })
})
