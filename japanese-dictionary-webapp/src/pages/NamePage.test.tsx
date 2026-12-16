import { render, screen } from '@testing-library/react'
import { tabTo } from '../test/keyboard'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { server } from '../test/server'

const tanaka = {
  entSeq: 5000000,
  kanji: ['田中'],
  readings: ['たなか'],
  nameTypes: ['family or surname'],
  translations: ['Tanaka'],
}

function renderAt(path: string) {
  server.use(http.get(`${API_BASE}/api/v1/names/5000000`, () => HttpResponse.json(tanaka)))
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('name page', () => {
  it('loads directly from its URL', async () => {
    renderAt('/name/5000000')
    expect(await screen.findByRole('heading', { level: 2, name: '田中' })).toBeInTheDocument()
    expect(screen.getByText('たなか')).toHaveAttribute('lang', 'ja')
    expect(screen.getByText('Tanaka')).toBeInTheDocument()
    expect(screen.getByText('family or surname')).toBeInTheDocument()
  })

  it('links each kanji of a writing: 田中 links 田 and 中', async () => {
    renderAt('/name/5000000')
    const tian = await screen.findByRole('link', { name: '田' })
    const zhong = screen.getByRole('link', { name: '中' })
    expect(tian).toHaveAttribute('href', '/kanji/' + encodeURIComponent('田'))
    expect(zhong).toHaveAttribute('href', '/kanji/' + encodeURIComponent('中'))
  })

  it('shows a not-found message for an unknown name', async () => {
    server.use(http.get(`${API_BASE}/api/v1/names/1`, () => new HttpResponse(null, { status: 404 })))
    render(
      <MemoryRouter initialEntries={['/name/1']}>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('has no axe violations and the kanji links work by keyboard', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/name/5000000')
    await screen.findByRole('link', { name: '田' })
    expect(await axe(container)).toHaveNoViolations()
    await tabTo(user, screen.getByRole('link', { name: '田' }))
    expect(screen.getByRole('link', { name: '田' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: '中' })).toHaveFocus()
  })
})
