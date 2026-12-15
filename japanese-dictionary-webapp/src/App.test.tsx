import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from './App'
import { searchRequests } from './test/server'

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('search page', () => {
  beforeEach(() => {
    searchRequests.length = 0
  })

  it('sends nothing while typing, and one request to the API base on Enter', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('searchbox'), 'taberu')
    expect(searchRequests).toHaveLength(0)

    await user.keyboard('{Enter}')
    expect(await screen.findByRole('status')).toHaveTextContent('1')
    expect(searchRequests).toHaveLength(1)
    expect(searchRequests[0].origin).toBe('http://localhost:8080')
    expect(searchRequests[0].searchParams.get('q')).toBe('taberu')
  })

  it('has no accessibility violations', async () => {
    const { container } = renderApp()
    expect(await axe(container)).toHaveNoViolations()
  })
})
