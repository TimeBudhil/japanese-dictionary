import { render, screen } from '@testing-library/react'
import { http, HttpResponse, delay } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { API_BASE } from '../config'
import { searchBody } from '../test/fixtures'
import { server } from '../test/server'

const kanjiHit = {
  type: 'kanji' as const,
  result: { character: '生', onyomi: [], kunyomi: [], meanings: ['life'], strokeCount: 5, grade: 1, joyo: true, frequency: null },
}

describe('empty state waits for both columns (R44.4, S8)', () => {
  it('does not show "No results found" while the kanji column is still loading', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/search`, async ({ request }) => {
        const types = new URL(request.url).searchParams.getAll('types')
        if (types.includes('kanji')) {
          await delay(300)
          return HttpResponse.json(searchBody({ content: [kanjiHit], page: { size: 20, number: 0, totalElements: 1, totalPages: 1 } }))
        }
        return HttpResponse.json(searchBody({ content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }))
      }),
    )
    render(
      <MemoryRouter initialEntries={['/search?q=sei']}>
        <App />
      </MemoryRouter>,
    )
    await new Promise((r) => setTimeout(r, 150))
    expect(screen.queryByText('No results found.')).not.toBeInTheDocument()
    expect(await screen.findByText('life')).toBeInTheDocument()
    expect(screen.queryByText('No results found.')).not.toBeInTheDocument()
  })
})
