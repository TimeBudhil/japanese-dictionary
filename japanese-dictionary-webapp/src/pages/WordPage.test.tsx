import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'

const nihongo = {
  entSeq: 1464530,
  common: true,
  kanji: ['日本語'],
  readings: ['にほんご'],
  senses: [{ glosses: ['Japanese (language)'], partsOfSpeech: ['n'], miscTags: [] }],
}

const kanjiHref = (ch: string) => `/kanji/${encodeURIComponent(ch)}`

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  server.use(
    http.get(`${API_BASE}/api/v1/vocabulary/1464530`, () => HttpResponse.json(nihongo)),
    http.get(`${API_BASE}/api/v1/vocabulary/1`, () =>
      HttpResponse.json({ status: 404, title: 'Not Found' }, { status: 404 }),
    ),
  )
})

describe('word page', () => {
  it('loads directly from its URL', async () => {
    renderAt('/word/1464530')
    expect(await screen.findByRole('heading', { level: 2, name: '日本語' })).toBeInTheDocument()
    expect(screen.getByText('にほんご')).toBeInTheDocument()
    expect(screen.getByText('Japanese (language)')).toBeInTheDocument()
  })

  it('links 日, 本 and 語 to their kanji pages', async () => {
    renderAt('/word/1464530')
    await screen.findByRole('heading', { level: 2, name: '日本語' })
    for (const ch of ['日', '本', '語']) {
      expect(screen.getByRole('link', { name: ch })).toHaveAttribute('href', kanjiHref(ch))
    }
  })

  it('links only the kanji of a mixed writing, not kana', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/vocabulary/2`, () =>
        HttpResponse.json({ ...nihongo, entSeq: 2, kanji: ['食べる'], readings: ['たべる'] }),
      ),
    )
    renderAt('/word/2')
    await screen.findByRole('heading', { level: 2 })
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByRole('link', { name: '食' })).toHaveAttribute('href', kanjiHref('食'))
  })

  it('shows an error message for an unknown word', async () => {
    renderAt('/word/1')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('has no accessibility violations, marks Japanese text, and works by keyboard', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/word/1464530')
    await screen.findByRole('heading', { level: 2, name: '日本語' })
    expect(await axe(container)).toHaveNoViolations()
    expect(screen.getByRole('heading', { level: 2, name: '日本語' })).toHaveAttribute('lang', 'ja')

    await user.tab()
    expect(screen.getByRole('link', { name: '日' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '本' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '語' })).toHaveFocus()
  })
})
