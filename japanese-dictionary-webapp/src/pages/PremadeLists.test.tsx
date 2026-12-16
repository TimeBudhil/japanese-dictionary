import { render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { knownWord } from '../test/fixtures'
import { server } from '../test/server'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('premade catalogue page (R36.1)', () => {
  it('shows JLPT N5 and jōyō grade 1, each linking to its list page', async () => {
    renderAt('/premade')
    expect(await screen.findByRole('link', { name: 'JLPT N5 words' })).toHaveAttribute('href', '/premade/jlpt-n5')
    expect(screen.getByRole('link', { name: 'Jōyō kanji, grade 1' })).toHaveAttribute('href', '/premade/joyo-grade-1')
  })

  it('groups the lists by kind', async () => {
    renderAt('/premade')
    await screen.findByRole('link', { name: 'JLPT N5 words' })
    const jlpt = screen.getByRole('region', { name: 'JLPT words' })
    expect(within(jlpt).getByRole('link', { name: 'JLPT N5 words' })).toBeInTheDocument()
    expect(within(jlpt).queryByRole('link', { name: 'Jōyō kanji, grade 1' })).not.toBeInTheDocument()
    const joyo = screen.getByRole('region', { name: 'Jōyō kanji' })
    expect(within(joyo).getByRole('link', { name: 'Jōyō kanji, grade 1' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Parts of speech' })).getByRole('link', { name: 'Nouns' })).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderAt('/premade')
    await screen.findByRole('link', { name: 'JLPT N5 words' })
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('premade list page (R36.2)', () => {
  it('shows page 2 of jlpt-n5 with the next entries', async () => {
    renderAt('/premade/jlpt-n5?page=1')
    expect(await screen.findByRole('link', { name: '飲む' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '食べる' })).not.toBeInTheDocument()
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
  })

  it('moves to the next page with the Next button', async () => {
    const user = userEvent.setup()
    renderAt('/premade/jlpt-n5')
    await screen.findByRole('link', { name: '食べる' })
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByRole('link', { name: '飲む' })).toBeInTheDocument()
  })

  it('opens the word page when an entry is clicked', async () => {
    const user = userEvent.setup()
    renderAt('/premade/jlpt-n5')
    const link = await screen.findByRole('link', { name: '食べる' })
    expect(link).toHaveAttribute('href', '/word/1358280')
    await user.click(link)
    expect(await screen.findByRole('heading', { name: '食べる' })).toBeInTheDocument()
  })

  it('lists kanji entries linking to the kanji page', async () => {
    renderAt('/premade/joyo-grade-1')
    expect(await screen.findByRole('link', { name: '一' })).toHaveAttribute('href', '/kanji/%E4%B8%80')
  })

  it('says so for an unknown list', async () => {
    renderAt('/premade/nope')
    expect(await screen.findByRole('alert')).toHaveTextContent('List not found')
  })

  it('has no accessibility violations', async () => {
    const { container } = renderAt('/premade/jlpt-n5')
    await screen.findByRole('link', { name: '食べる' })
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('premade list page reads (D177)', () => {
  it('describes a page of 60 entries with one batch call, not one request per entry', async () => {
    const nums = Array.from({ length: 60 }, (_, i) => i + 1)
    const page = {
      content: nums.map((n) => ({ entSeq: knownWord(n).entSeq, tier: 'EXACT', common: true })),
      page: { size: 60, number: 0, totalElements: 60, totalPages: 1 },
    }
    const requests: URL[] = []
    server.use(
      http.get(`${API_BASE}/api/v1/lists/many`, () => HttpResponse.json(page)),
      http.get(`${API_BASE}/api/v1/vocabulary`, ({ request }) => {
        const url = new URL(request.url)
        requests.push(url)
        const ids = url.searchParams.get('ids')?.split(',') ?? []
        return HttpResponse.json(ids.map((id) => knownWord(Number(id) - 2_000_000)))
      }),
      http.get(`${API_BASE}/api/v1/vocabulary/:id`, ({ request }) => {
        requests.push(new URL(request.url))
        return HttpResponse.json({ status: 500 }, { status: 500 })
      }),
    )
    renderAt('/premade/many')
    expect(await screen.findByRole('link', { name: '単語60' })).toHaveAttribute('href', '/word/2000060')
    expect(requests.map((u) => u.pathname + (u.searchParams.has('ids') ? '?ids' : ''))).toEqual(['/api/v1/vocabulary?ids'])
  })
})
