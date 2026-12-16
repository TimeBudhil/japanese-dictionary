import { render, screen } from '@testing-library/react'
import { tabTo } from '../test/keyboard'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('sentence page', () => {
  it('loads directly at its URL and shows the sentence', async () => {
    renderAt('/sentence/170682')
    expect(await screen.findByText('最近の猫はネズミを食べない。')).toHaveAttribute('lang', 'ja')
    expect(screen.getByText("Modern cats don't eat rats.")).toBeInTheDocument()
  })

  it('opens the word page for 食べる when 食べない is clicked', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/vocabulary/1358280`, () =>
        HttpResponse.json({
          entSeq: 1358280,
          common: true,
          kanji: ['食べる'],
          readings: ['たべる'],
          senses: [{ glosses: ['to eat'], partsOfSpeech: ['v1'], miscTags: [] }],
        }),
      ),
    )
    const user = userEvent.setup()
    renderAt('/sentence/170682')
    const link = await screen.findByRole('link', { name: '食べない' })
    expect(link).toHaveAttribute('href', '/word/1358280')
    await user.click(link)
    expect(await screen.findByRole('heading', { level: 2, name: '食べる' })).toBeInTheDocument()
  })

  it('shows a segment with no entry as plain text', async () => {
    renderAt('/sentence/170682')
    await screen.findByRole('link', { name: '猫' })
    expect(screen.queryByRole('link', { name: 'は' })).not.toBeInTheDocument()
    expect(screen.getByText('は')).toHaveAttribute('lang', 'ja')
  })

  it('shows a not-found message for an unknown id', async () => {
    renderAt('/sentence/999')
    expect(await screen.findByRole('alert')).toHaveTextContent('Sentence not found')
  })

  it('has no axe violations and its links are reachable by keyboard', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/sentence/170682')
    await screen.findByRole('link', { name: '猫' })
    expect(await axe(container)).toHaveNoViolations()
    await tabTo(user, screen.getByRole('button', { name: 'Furigana' }))
    expect(screen.getByRole('button', { name: 'Furigana' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '猫' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '食べない' })).toHaveFocus()
  })
})
