import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { taberuBody } from '../test/fixtures'
import { searchRequests, server } from '../test/server'

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  )
}

const chip = (name: string) => screen.getByRole('button', { name })

describe('results filter chips (R44.1)', () => {
  beforeEach(() => {
    searchRequests.length = 0
  })

  it('shows no chip pressed and asks the main column for vocabulary and the kanji column for kanji', async () => {
    renderAt('/search?q=taberu')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    for (const name of ['Vocabulary', 'Kanji/Radicals', 'Names', 'Sentences']) {
      expect(chip(name)).toHaveAttribute('aria-pressed', 'false')
    }
    expect(searchRequests.map((u) => u.searchParams.getAll('types').join()).sort()).toEqual(['kanji', 'vocabulary'])
  })

  it('clicking Kanji sends types=kanji and the options popover shows Kanji selected', async () => {
    const user = userEvent.setup()
    renderAt('/search?q=taberu')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    await user.click(chip('Kanji/Radicals'))
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests.at(-1)!.searchParams.getAll('types')).toEqual(['kanji'])
    expect(chip('Kanji/Radicals')).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Search options' }))
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Kanji/Radicals' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the same view when the URL is loaded again', async () => {
    renderAt('/search?q=taberu&types=kanji')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(chip('Kanji/Radicals')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Names')).toHaveAttribute('aria-pressed', 'false')
  })

  it('adds a second type, and removes an active one back to no types', async () => {
    const user = userEvent.setup()
    renderAt('/search?q=taberu&types=kanji')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    await user.click(chip('Names'))
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests.map((u) => u.searchParams.getAll('types').join()).slice(-2).sort()).toEqual(['kanji', 'names'])
    await user.click(chip('Kanji/Radicals'))
    await user.click(chip('Names'))
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(searchRequests.map((u) => u.searchParams.getAll('types').join()).slice(-2).sort()).toEqual(['kanji', 'vocabulary'])
  })

  it('shows the chips above the empty-state message when nothing is found', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/search`, () =>
        HttpResponse.json({ ...taberuBody, content: [], page: { ...taberuBody.page, totalElements: 0, totalPages: 0 } }),
      ),
    )
    renderAt('/search?q=zzzz')
    const message = await screen.findByText(/no results/i)
    const kanji = chip('Kanji/Radicals')
    expect(kanji.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderAt('/search?q=taberu&types=kanji')
    await screen.findByRole('heading', { name: 'Vocabulary' })
    expect(await axe(container)).toHaveNoViolations()
  })
})
