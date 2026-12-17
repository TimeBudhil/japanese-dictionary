import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  )
}

describe('mobile kanji strip (R44.2, D203)', () => {
  it('puts the kanji list before the first vocabulary row in the DOM, each kanji linking to its page', async () => {
    renderAt('/search?q=taberu')
    const vocab = await screen.findByRole('heading', { name: 'Vocabulary' })
    const kanji = screen.getByRole('complementary')
    const link = within(kanji).getByRole('link', { name: '食' })
    expect(link).toHaveAttribute('href', `/kanji/${encodeURIComponent('食')}`)
    expect(kanji.compareDocumentPosition(vocab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('styles the strip to scroll inside itself below the narrow breakpoint, without meanings', () => {
    const css = readFileSync('src/pages/Results.css', 'utf8')
    const narrow = css.slice(css.indexOf('@media (max-width: 759px)'))
    expect(narrow).toMatch(/\.results-kanji ul\s*{[^}]*overflow-x:\s*auto/)
    expect(narrow).toMatch(/\.kanji-meanings\s*{[^}]*display:\s*none/)
  })
})
