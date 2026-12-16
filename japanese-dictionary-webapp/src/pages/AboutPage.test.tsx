import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const sources: [string, string][] = [
  ['JMdict', 'https://www.edrdg.org/edrdg/licence.html'],
  ['JMnedict', 'https://www.edrdg.org/edrdg/licence.html'],
  ['KanjiDic2', 'https://www.edrdg.org/edrdg/licence.html'],
  ['RADKFILE', 'https://www.edrdg.org/edrdg/licence.html'],
  ['KanjiVG', 'https://creativecommons.org/licenses/by-sa/3.0/'],
  ['Tatoeba', 'https://creativecommons.org/licenses/by/2.0/fr/'],
  ['JmdictFurigana', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['OpenJLPT', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['KanjiCanvas', 'https://opensource.org/licenses/MIT'],
]

describe('About page (R25.1)', () => {
  it.each(sources)('credits %s with a licence link', (name, href) => {
    renderApp('/about')
    const item = screen.getByText(name, { selector: 'strong' }).closest('li')!
    expect(within(item).getByRole('link', { name: /licen[cs]e|CC BY|MIT/i })).toHaveAttribute('href', href)
  })

  it('shows contact information', () => {
    renderApp('/about')
    expect(screen.getByRole('heading', { name: 'Contact' })).toBeInTheDocument()
    expect(screen.getByText(/contact information to be added/i)).toBeInTheDocument()
  })

  it('opens from the top bar and from home', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp('/history')
    await user.click(screen.getByRole('link', { name: 'About' }))
    expect(screen.getByRole('heading', { name: 'About', level: 2 })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: /sources/i })).toBeInTheDocument()
    unmount()
    renderApp('/')
    await user.click(screen.getByRole('link', { name: 'About' }))
    expect(screen.getByRole('list', { name: /sources/i })).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderApp('/about')
    expect(await axe(container)).toHaveNoViolations()
  })
})
