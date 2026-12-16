import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from './App'
import { server } from './test/server'

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function search(user: ReturnType<typeof userEvent.setup>, text: string) {
  const box = screen.getByRole('searchbox')
  await user.clear(box)
  await user.type(box, `${text}{Enter}`)
  await screen.findByRole('heading', { name: 'Vocabulary' })
}

/** The top bar's History link arrives with task 05; here the page is opened by its URL, as after a reload. */
async function openHistory(view: { unmount: () => void }) {
  view.unmount()
  const next = renderApp('/history')
  await screen.findByRole('heading', { name: 'History' })
  return next
}

describe('search history (R22.1, D175)', () => {
  let view: ReturnType<typeof renderApp>

  beforeEach(() => localStorage.clear())

  it('lists past searches newest first and moves a repeat to the top', async () => {
    const user = userEvent.setup()
    view = renderApp()
    await search(user, 'alpha')
    await search(user, 'beta')
    await search(user, 'alpha')
    view = await openHistory(view)
    const items = within(screen.getByRole('list', { name: 'Past searches' })).getAllByRole('listitem')
    expect(items.map((li) => li.textContent)).toEqual(['alpha', 'beta'])
  })

  it('sends no request that contains an earlier search', async () => {
    const seen: string[] = []
    server.events.on('request:start', async ({ request }) => {
      seen.push(`${request.url} ${await request.clone().text()}`)
    })
    const user = userEvent.setup()
    view = renderApp()
    await search(user, 'secretone')
    await search(user, 'secondq')
    view = await openHistory(view)
    expect(seen.filter((s) => s.includes('secretone') && !s.includes('q=secretone'))).toEqual([])
    expect(seen.filter((s) => s.includes('secondq') && s.includes('secretone'))).toEqual([])
    server.events.removeAllListeners()
  })

  it('Clear empties the list', async () => {
    const user = userEvent.setup()
    view = renderApp()
    await search(user, 'alpha')
    view = await openHistory(view)
    await user.click(screen.getByRole('button', { name: 'Clear history' }))
    expect(screen.queryByRole('list', { name: 'Past searches' })).not.toBeInTheDocument()
    expect(screen.getByText('No searches yet.')).toBeInTheDocument()
  })

  it('keeps nothing when turned off, and says it is off', async () => {
    const user = userEvent.setup()
    view = renderApp()
    await search(user, 'alpha')
    view = await openHistory(view)
    await user.click(screen.getByRole('checkbox', { name: 'Keep search history' }))
    expect(screen.getByText('Search history is off.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Past searches' })).not.toBeInTheDocument()
    await search(user, 'beta')
    view = await openHistory(view)
    expect(screen.getByText('Search history is off.')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Keep search history' }))
    expect(screen.getByText('No searches yet.')).toBeInTheDocument()
  })

  it('keeps only the newest 50, and passes axe', async () => {
    const user = userEvent.setup()
    localStorage.setItem(
      'searchHistory',
      JSON.stringify(Array.from({ length: 50 }, (_, i) => `old${i}`)),
    )
    view = renderApp()
    await search(user, 'fresh')
    view = await openHistory(view)
    const past = within(screen.getByRole('list', { name: 'Past searches' })).getAllByRole('listitem')
    expect(past).toHaveLength(50)
    expect(past[0]).toHaveTextContent('fresh')
    expect(past[49]).toHaveTextContent('old48')
    expect(await axe(view.container)).toHaveNoViolations()
  })
})
