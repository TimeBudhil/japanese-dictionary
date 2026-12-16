import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { strings } from '../strings'

const DAY = 24 * 60 * 60 * 1000
const START = new Date('2026-01-01T09:00:00Z').getTime()

function renderLists() {
  return render(
    <MemoryRouter initialEntries={['/lists']}>
      <App />
    </MemoryRouter>,
  )
}

function stubStorage(persist: () => Promise<boolean>) {
  const fn = vi.fn(persist)
  Object.defineProperty(navigator, 'storage', { value: { persist: fn }, configurable: true })
  return fn
}

async function backUp(user: ReturnType<typeof userEvent.setup>) {
  URL.createObjectURL = () => 'blob:backup'
  URL.revokeObjectURL = () => undefined
  HTMLAnchorElement.prototype.click = () => undefined
  await user.click(await screen.findByRole('button', { name: strings.backUp }))
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(START)
})
afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'storage')
})

describe('Persistent storage request (R17.6)', () => {
  it('asks the browser once, not again on the next visit', async () => {
    const persist = stubStorage(async () => true)
    renderLists().unmount()
    renderLists()
    await screen.findByRole('heading', { name: strings.listsHeading })
    expect(persist).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['refuses', async () => false],
    ['throws', async () => Promise.reject(new Error('no'))],
  ])('keeps working when the browser %s', async (_n, impl) => {
    stubStorage(impl)
    renderLists()
    expect(await screen.findByRole('heading', { name: strings.listsHeading })).toBeInTheDocument()
  })

  it('keeps working when the browser has no storage manager', async () => {
    renderLists()
    expect(await screen.findByRole('heading', { name: strings.listsHeading })).toBeInTheDocument()
  })
})

describe('30-day backup reminder (R17.6)', () => {
  it('appears after 30 days without a backup, not before', async () => {
    renderLists().unmount()
    vi.setSystemTime(START + 29 * DAY)
    const early = renderLists()
    await screen.findByRole('heading', { name: strings.listsHeading })
    expect(screen.queryByText(strings.backupReminder)).not.toBeInTheDocument()
    early.unmount()
    vi.setSystemTime(START + 30 * DAY)
    renderLists()
    const note = await screen.findByText(strings.backupReminder)
    expect(note).toBeInTheDocument()
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('counts from the last backup, and making a backup clears it', async () => {
    const user = userEvent.setup()
    renderLists().unmount()
    vi.setSystemTime(START + 40 * DAY)
    const first = renderLists()
    await screen.findByText(strings.backupReminder)
    await backUp(user)
    expect(screen.queryByText(strings.backupReminder)).not.toBeInTheDocument()
    first.unmount()
    vi.setSystemTime(START + 69 * DAY)
    const again = renderLists()
    await screen.findByRole('heading', { name: strings.listsHeading })
    expect(screen.queryByText(strings.backupReminder)).not.toBeInTheDocument()
    again.unmount()
    vi.setSystemTime(START + 70 * DAY)
    renderLists()
    expect(await screen.findByText(strings.backupReminder)).toBeInTheDocument()
  })
})
