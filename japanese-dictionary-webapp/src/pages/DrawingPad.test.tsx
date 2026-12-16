import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { strings } from '../strings'
import { nekoStrokePaths } from '../test/nekoStrokes'
import { searchRequests, server } from '../test/server'
import { drawPaths } from '../test/strokes'

const CANVAS_SIZE = 300

async function openPad() {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  await user.click(screen.getByRole('button', { name: strings.drawButton }))
  const canvas = await screen.findByLabelText(strings.drawCanvas)
  return { user, canvas }
}

describe('drawing pad (R21.3)', () => {
  it('lists 猫 among the first 10 candidates after drawing it, with no network request', async () => {
    const requests: string[] = []
    server.events.on('request:start', ({ request }) => requests.push(request.url))
    const { canvas } = await openPad()
    requests.length = 0

    drawPaths(canvas, nekoStrokePaths, CANVAS_SIZE / 109)

    const list = await screen.findByRole('list', { name: strings.drawCandidates }, { timeout: 30000 })
    const candidates = Array.from(list.querySelectorAll('button')).map((b) => b.textContent)
    expect(candidates.length).toBeLessThanOrEqual(10)
    expect(candidates).toContain('猫')
    expect(requests).toEqual([])
  }, 60000)

  it('puts a clicked candidate into the search box without searching', async () => {
    const { user, canvas } = await openPad()
    drawPaths(canvas, nekoStrokePaths, CANVAS_SIZE / 109)
    const candidate = await screen.findByRole('button', { name: '猫' }, { timeout: 30000 })
    const searchesBefore = searchRequests.length
    await user.click(candidate)
    await waitFor(() => expect(screen.getByLabelText(strings.searchLabel)).toHaveValue('猫'))
    // Let any search the click might have started reach the server and render before asserting there is none.
    await act(() => new Promise((resolve) => setTimeout(resolve, 150)))
    expect(searchRequests).toHaveLength(searchesBefore)
    expect(screen.queryByRole('heading', { name: strings.groupVocabulary })).not.toBeInTheDocument()
  }, 60000)

  it('opens and closes by keyboard, and has no axe violations', async () => {
    const { user } = await openPad()
    expect(await axe(document.body)).toHaveNoViolations()
    await user.keyboard('{Escape}')
    expect(screen.queryByLabelText(strings.drawCanvas)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.drawButton })).toHaveFocus()
  })
})
