import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <Routes>
        <Route path="/word/:entSeq" element={null} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('sentence page', () => {
  it('loads directly at its URL and shows the sentence', async () => {
    renderAt('/sentence/170682')
    expect(await screen.findByText('猫は食べない')).toHaveAttribute('lang', 'ja')
    expect(screen.getByText('Cats do not eat it.')).toBeInTheDocument()
  })

  it('links 食べ to the word page for 食べる', async () => {
    const user = userEvent.setup()
    renderAt('/sentence/170682')
    const link = await screen.findByRole('link', { name: '食べ' })
    expect(link).toHaveAttribute('href', '/word/1358280')
    await user.click(link)
    expect(screen.queryByRole('link', { name: '食べ' })).not.toBeInTheDocument()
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
    await user.tab()
    expect(screen.getByRole('link', { name: '猫' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '食べ' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('link', { name: '食べ' })).not.toBeInTheDocument()
  })
})
