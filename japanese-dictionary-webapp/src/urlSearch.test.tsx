import { useEffect } from 'react'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { App } from './App'
import { searchRequests } from './test/server'

const probe = { nav: (() => {}) as ReturnType<typeof useNavigate>, where: '' }
function Probe() {
  const navigate = useNavigate()
  const l = useLocation()
  useEffect(() => {
    probe.nav = navigate
    probe.where = l.pathname + l.search
  })
  return null
}

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Probe />
      <App />
    </MemoryRouter>,
  )
}

describe('search URL and layout route (D173)', () => {
  beforeEach(() => {
    searchRequests.length = 0
  })

  it('puts query, types, lang and page in /search on Enter', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.type(screen.getByRole('searchbox'), 'taberu')
    await user.click(screen.getByRole('button', { name: 'Search options' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Names' }))
    await user.click(screen.getByLabelText('English'))
    await user.keyboard('{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    const url = new URL(probe.where, 'http://x')
    expect(url.pathname).toBe('/search')
    expect(url.searchParams.get('q')).toBe('taberu')
    expect(url.searchParams.getAll('types')).toEqual(['names'])
    expect(url.searchParams.get('lang')).toBe('en')
  })

  it('shows the same results and input after a reload of the results URL', async () => {
    renderApp('/search?q=taberu&types=vocabulary&types=kanji')
    expect(await screen.findByRole('heading', { name: 'Vocabulary' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('taberu')
    await userEvent.click(screen.getByRole('button', { name: 'Search options' }))
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Kanji/Radicals' })).toHaveAttribute('aria-pressed', 'true')
    // One request per column: vocabulary for the main column, kanji for the side column (D210).
    expect(searchRequests.map((u) => u.searchParams.getAll('types').join())).toEqual(expect.arrayContaining(['vocabulary', 'kanji']))
    expect(searchRequests).toHaveLength(2)
    expect(searchRequests[0].searchParams.get('q')).toBe('taberu')
  })

  it('restores the earlier search on back and forward', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    await user.clear(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), 'neko{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests.at(-1)?.searchParams.get('q')).toBe('neko')

    await act(async () => probe.nav(-1))
    expect(screen.getByRole('searchbox')).toHaveValue('taberu')
    expect(searchRequests.at(-1)?.searchParams.get('q')).toBe('taberu')

    await act(async () => probe.nav(1))
    expect(screen.getByRole('searchbox')).toHaveValue('neko')
    expect(searchRequests.at(-1)?.searchParams.get('q')).toBe('neko')
  })

  it('does not search while typing', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.type(screen.getByRole('searchbox'), 'taberu')
    expect(searchRequests).toHaveLength(0)
    expect(probe.where).toBe('/')
  })

  it('keeps the same input node from home to results to a detail page', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const input = screen.getByRole('searchbox')
    await user.type(input, 'taberu{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(screen.getByRole('searchbox')).toBe(input)
    await user.click(screen.getByRole('link', { name: '食べる' }))
    expect(probe.where).toBe('/word/1358280')
    expect(screen.getByRole('searchbox')).toBe(input)
    expect(input).toHaveValue('taberu')
  })
})
