import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { taberuBody } from '../test/fixtures'
import { searchRequests } from '../test/server'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'
import { server } from '../test/server'

function renderApp() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
}

const openOptions = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Search options' }))

describe('search box filters', () => {
  beforeEach(() => {
    searchRequests.length = 0
  })

  it('sends the sentences type for 食べる #sentences, without the tag in q', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), '食べる #sentences{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    const p = searchRequests[0].searchParams
    expect(p.get('q')).toBe('食べる')
    expect(p.getAll('types')).toEqual(['sentences'])
    expect(p.has('tags')).toBe(false)
  })

  it('sends the slang tag for #slang やば', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), '#slang やば{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    const p = searchRequests[0].searchParams
    expect(p.get('q')).toBe('やば')
    expect(p.getAll('tags')).toEqual(['slang'])
    expect(p.has('types')).toBe(false)
  })

  it('sends types=names when Names is picked', async () => {
    const user = userEvent.setup()
    renderApp()
    await openOptions(user)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Names' }))
    await user.type(screen.getByRole('searchbox'), '田中{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests[0].searchParams.getAll('types')).toEqual(['names'])
  })

  it('sends lang=en when English is picked, and nothing for Auto', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'sake{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests[0].searchParams.has('lang')).toBe(false)
    await openOptions(user)
    await user.click(screen.getByRole('radio', { name: 'English' }))
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests.at(-1)?.searchParams.get('lang')).toBe('en')
  })

  it('offers search as English after a converted romaji search, and searches lang=en', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    await user.click(await screen.findByRole('button', { name: 'Search as English' }))
    await screen.findByRole('heading', { name: 'Vocabulary' })
    const last = searchRequests.at(-1)!.searchParams
    expect(last.get('q')).toBe('taberu')
    expect(last.get('lang')).toBe('en')
  })

  it('offers no English alternative when the response has none', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/search`, () =>
        HttpResponse.json({ ...taberuBody, input: { ...taberuBody.input, englishAlternative: null } }),
      ),
    )
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'eat{Enter}')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(screen.queryByRole('button', { name: 'Search as English' })).not.toBeInTheDocument()
  })

  it('works by keyboard: Space picks a type, arrow keys move the language', async () => {
    const user = userEvent.setup()
    renderApp()
    await openOptions(user)
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Names' }).focus()
    await user.keyboard(' ')
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Names' })).toHaveAttribute('aria-pressed', 'true')
    screen.getByRole('radio', { name: 'Auto' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Japanese' })).toBeChecked()
  })

  it('on a results page, picking English reruns the search at once without Enter (R38.4)', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/search?q=sake']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Vocabulary' })
    const before = searchRequests.length
    await openOptions(user)
    await user.click(screen.getByRole('radio', { name: 'English' }))
    await vi.waitFor(() => expect(searchRequests.length).toBeGreaterThan(before))
    expect(searchRequests.at(-1)?.searchParams.get('lang')).toBe('en')
    expect(searchRequests.at(-1)?.searchParams.get('q')).toBe('sake')
  })

  it('on a results page, picking Names sends types=names, selects the chip and keeps the popover open (R38.4)', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/search?q=sake']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Vocabulary' })
    await openOptions(user)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Names' }))
    await vi.waitFor(() => expect(searchRequests.at(-1)?.searchParams.getAll('types')).toEqual(['names']))
    for (const names of screen.getAllByRole('button', { name: 'Names' })) expect(names).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Search options' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('shows no native checkbox or fieldset; types are chip-class toggle buttons, language a radiogroup (R38.8)', async () => {
    const user = userEvent.setup()
    renderApp()
    await openOptions(user)
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument()
    expect(dialog.querySelector('fieldset')).toBeNull()
    for (const name of ['Vocabulary', 'Kanji/Radicals', 'Names', 'Sentences']) {
      const b = within(dialog).getByRole('button', { name })
      expect(b).toHaveClass('btn', 'chip')
      expect(b).toHaveAttribute('aria-pressed', 'false')
    }
    expect(within(dialog).getByRole('radiogroup', { name: 'Input language' })).toBeInTheDocument()
    expect(within(dialog).getAllByRole('radio').map((r) => r.parentElement?.textContent)).toEqual(['Auto', 'Japanese', 'English'])
    expect(within(dialog).getByRole('radio', { name: 'Auto' })).toBeChecked()
  })

  it('has no accessibility violations with the options popover open on results', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter initialEntries={['/search?q=sake']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Vocabulary' })
    await openOptions(user)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations', async () => {
    const user = userEvent.setup()
    const { container } = renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu{Enter}')
    await screen.findByRole('button', { name: 'Search as English' })
    expect(await axe(container)).toHaveNoViolations()
  })
})
