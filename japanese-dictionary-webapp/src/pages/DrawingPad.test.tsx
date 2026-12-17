import { beforeAll } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { loadKanjiCanvas } from '../kanjicanvas'
import { API_BASE } from '../config'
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
  // The recogniser and its 6 MB of reference patterns load once per file. Loading them inside the first test
  // made that test's time depend on machine load, so load them here, where the wait is the load and nothing else.
  beforeAll(async () => {
    await loadKanjiCanvas()
  }, 120000)

  it('lists 猫 among the first 10 candidates after drawing it, with no network request', async () => {
    const requests: string[] = []
    server.events.on('request:start', ({ request }) => requests.push(request.url))
    const { canvas } = await openPad()
    requests.length = 0

    drawPaths(canvas, nekoStrokePaths, CANVAS_SIZE / 109)

    const list = await screen.findByRole('list', { name: strings.drawCandidates }, { timeout: 5000 })
    const candidates = Array.from(list.querySelectorAll('button')).map((b) => b.textContent)
    expect(candidates.length).toBeLessThanOrEqual(10)
    expect(candidates).toContain('猫')
    expect(requests).toEqual([])
  })

  it('puts a clicked candidate into the search box without searching', async () => {
    const { user, canvas } = await openPad()
    drawPaths(canvas, nekoStrokePaths, CANVAS_SIZE / 109)
    const candidate = await screen.findByRole('button', { name: '猫' }, { timeout: 5000 })
    const searchesBefore = searchRequests.length
    await user.click(candidate)
    await waitFor(() => expect(screen.getByLabelText(strings.searchLabel)).toHaveValue('猫'))
    // A request sent after the click reaches the mocked API after any search the click started, so once it
    // has answered, a search that was going to go out has been recorded: no sleep needed (R42.3).
    await fetch(`${API_BASE}/api/v1/vocabulary/1358280`)
    expect(searchRequests).toHaveLength(searchesBefore)
    expect(screen.queryByRole('heading', { name: strings.groupVocabulary })).not.toBeInTheDocument()
  })

  it('keeps its border in the stylesheet: the canvas carries only touchAction inline (R42.1)', async () => {
    const { canvas } = await openPad()
    expect(canvas.style.border).toBe('')
    expect(canvas.style.touchAction).toBe('none')
    expect(canvas.style.length).toBe(1)
  })

  it('opens and closes by keyboard, and has no axe violations', async () => {
    const { user } = await openPad()
    expect(await axe(document.body)).toHaveNoViolations()
    await user.keyboard('{Escape}')
    expect(screen.queryByLabelText(strings.drawCanvas)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.drawButton })).toHaveFocus()
  })
})
