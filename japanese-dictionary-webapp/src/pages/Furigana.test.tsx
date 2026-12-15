import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'
import { kanaOnlyWord, noFuriganaWord } from '../test/fixtures'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const toggle = () => screen.getByRole('button', { name: 'Furigana' })

const noSentences = http.get(`${API_BASE}/api/v1/sentences`, () => HttpResponse.json({ content: [] }))

describe('furigana toggle on the word page', () => {
  beforeEach(() => server.use(noSentences))

  it('shows and hides the readings above the kanji', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/word/1358280')
    await screen.findByRole('heading', { level: 2, name: '食べる' })
    expect(toggle()).toHaveAttribute('aria-pressed', 'false')
    expect(container.querySelector('rt')).toBeNull()

    await user.click(toggle())
    expect(toggle()).toHaveAttribute('aria-pressed', 'true')
    const rt = container.querySelector('h2 ruby rt')
    expect(rt).toHaveTextContent('た')
    expect(rt).toHaveAttribute('lang', 'ja')
    expect(container.querySelectorAll('h2 rt')).toHaveLength(1)

    await user.click(toggle())
    expect(container.querySelector('rt')).toBeNull()
  })

  it('keeps the kanji link to the kanji page while readings are shown', async () => {
    const user = userEvent.setup()
    renderAt('/word/1358280')
    await screen.findByRole('heading', { level: 2, name: '食べる' })
    await user.click(toggle())
    expect(screen.getByRole('link', { name: '食' })).toHaveAttribute('href', `/kanji/${encodeURIComponent('食')}`)
  })

  it('shows no ruby and no error for a kana-only word', async () => {
    server.use(http.get(`${API_BASE}/api/v1/vocabulary/1000010`, () => HttpResponse.json(kanaOnlyWord)))
    const user = userEvent.setup()
    const { container } = renderAt('/word/1000010')
    await screen.findByRole('heading', { level: 2, name: 'ええ' })
    await user.click(toggle())
    expect(container.querySelector('rt')).toBeNull()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows no ruby and no error for a word with no stored furigana', async () => {
    server.use(http.get(`${API_BASE}/api/v1/vocabulary/1000020`, () => HttpResponse.json(noFuriganaWord)))
    const user = userEvent.setup()
    const { container } = renderAt('/word/1000020')
    await screen.findByRole('heading', { level: 2, name: '胡乱' })
    await user.click(toggle())
    expect(container.querySelector('rt')).toBeNull()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('has no axe violations with the readings shown', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/word/1358280')
    await screen.findByRole('heading', { level: 2, name: '食べる' })
    await user.click(toggle())
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('furigana toggle on the sentence page', () => {
  it('shows and hides the readings of each kanji word', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/sentence/170682')
    await screen.findByRole('link', { name: '猫' })
    expect(container.querySelector('rt')).toBeNull()

    await user.click(toggle())
    const readings = Array.from(container.querySelectorAll('rt')).map((n) => n.textContent)
    expect(readings).toEqual(['ねこ', 'た'])

    await user.click(toggle())
    expect(container.querySelector('rt')).toBeNull()
  })

  it('puts the stem reading over 食 of the conjugated 食べない and leaves べない plain', async () => {
    const user = userEvent.setup()
    renderAt('/sentence/170682')
    await screen.findByRole('link', { name: '猫' })
    await user.click(toggle())
    const link = screen.getByRole('link', { name: /食/ })
    expect(link).toHaveAttribute('href', '/word/1358280')
    expect(link).toHaveTextContent('食(た)べない')
  })

  it('shows no error for a word with no stored furigana', async () => {
    const user = userEvent.setup()
    renderAt('/sentence/170682')
    await screen.findByRole('link', { name: '猫' })
    await user.click(toggle())
    expect(screen.getByText('最近')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('has no axe violations with the readings shown', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/sentence/170682')
    await screen.findByRole('link', { name: '猫' })
    await user.click(toggle())
    expect(await axe(container)).toHaveNoViolations()
  })
})
