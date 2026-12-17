import { readFileSync } from 'node:fs'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { strings } from '../strings'
import { nekoStrokePaths } from '../test/nekoStrokes'
import { searchRequests, server } from '../test/server'
import { drawPaths } from '../test/strokes'

const layoutCss = readFileSync('src/pages/Layout.css', 'utf8')
const CANVAS_SIZE = 300

function kanji(character: string, strokeCount: number) {
  return { character, onyomi: [], kunyomi: [], meanings: [], strokeCount, grade: null, joyo: true, frequency: null }
}

function mockRadicals() {
  server.use(
    http.get(`${API_BASE}/api/v1/radicals`, () =>
      HttpResponse.json([
        { strokeCount: 2, radicals: [{ character: '化', kanjiCount: 40 }] },
        { strokeCount: 4, radicals: [{ character: '木', kanjiCount: 300 }] },
      ]),
    ),
    http.get(`${API_BASE}/api/v1/kanji`, ({ request }) => {
      const picked = new URL(request.url).searchParams.getAll('radicals')
      const content = picked.length === 2 ? [kanji('休', 6), kanji('体', 7)] : [kanji('化', 2)]
      return HttpResponse.json({ content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } })
    }),
  )
}

function renderApp() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
}

const icon = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  searchRequests.length = 0
})

describe('radical picker and drawing pad share one popover slot (R38.1)', () => {
  it('opening the drawing pad closes the radical picker, each under the input', async () => {
    mockRadicals()
    const user = userEvent.setup()
    renderApp()
    await user.click(icon(strings.radicalPickerButton))
    const picker = screen.getByRole('dialog', { name: strings.radicalPickerHeading })
    expect(screen.getByRole('search')).toContainElement(picker)
    await user.click(icon(strings.drawButton))
    expect(screen.queryByRole('dialog', { name: strings.radicalPickerHeading })).toBeNull()
    expect(screen.getByRole('search')).toContainElement(screen.getByRole('dialog', { name: strings.drawTitle }))
    expect(icon(strings.radicalPickerButton)).toHaveAttribute('aria-expanded', 'false')
    expect(icon(strings.drawButton)).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('picking appends and keeps the popover open (R38.3, D185)', () => {
  it('picking 休 then 体 from the radical picker leaves 休体, the popover open and no search', async () => {
    mockRadicals()
    const user = userEvent.setup()
    renderApp()
    await user.click(icon(strings.radicalPickerButton))
    await user.click(await screen.findByRole('button', { name: '亻 (person)' }))
    await user.click(screen.getByRole('button', { name: '木' }))
    await user.click(await screen.findByRole('button', { name: '休' }))
    await user.click(screen.getByRole('button', { name: '体' }))
    expect(screen.getByRole('searchbox')).toHaveValue('休体')
    expect(screen.getByRole('dialog', { name: strings.radicalPickerHeading })).toBeInTheDocument()
    await fetch(`${API_BASE}/api/v1/vocabulary/1358280`)
    expect(searchRequests).toHaveLength(0)
  })

  it('clears the drawing pad after a candidate is picked, and the popover stays open', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(icon(strings.drawButton))
    const canvas = await screen.findByLabelText(strings.drawCanvas)
    drawPaths(canvas, nekoStrokePaths, CANVAS_SIZE / 109)
    await user.click(await screen.findByRole('button', { name: '猫' }, { timeout: 30000 }))
    expect(screen.getByRole('searchbox')).toHaveValue('猫')
    expect(screen.getByRole('dialog', { name: strings.drawTitle })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('list', { name: strings.drawCandidates })).toBeNull())
    expect(screen.getByText(strings.drawNoCandidates)).toBeInTheDocument()
    await fetch(`${API_BASE}/api/v1/vocabulary/1358280`)
    expect(searchRequests).toHaveLength(0)
  }, 60000)
})

describe('keyboard path through the radical picker (R38.5, D115)', () => {
  it('takes 亻 and 木, picks 休, and Esc returns focus to the icon', async () => {
    mockRadicals()
    const user = userEvent.setup()
    renderApp()
    icon(strings.radicalPickerButton).focus()
    await user.keyboard('{Enter}')
    const popover = screen.getByRole('dialog', { name: strings.radicalPickerHeading })
    expect(popover).toContainElement(document.activeElement as HTMLElement)
    const press = async (name: string) => {
      const el = await within(popover).findByRole('button', { name })
      for (let i = 0; i < 20 && document.activeElement !== el; i++) await user.tab()
      expect(el).toHaveFocus()
      await user.keyboard('{Enter}')
    }
    await press('亻 (person)')
    await press('木')
    await press('休')
    expect(screen.getByRole('searchbox')).toHaveValue('休')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(icon(strings.radicalPickerButton)).toHaveFocus()
  })
})

describe('tool icons and failures (R38.1, N4.1)', () => {
  it('names each icon, sets aria-expanded, and moves focus into the drawing pad popover', async () => {
    const user = userEvent.setup()
    renderApp()
    for (const name of [strings.drawButton, strings.radicalPickerButton]) {
      expect(icon(name)).toHaveAttribute('aria-expanded', 'false')
    }
    await user.click(icon(strings.drawButton))
    await screen.findByLabelText(strings.drawCanvas)
    expect(screen.getByRole('dialog', { name: strings.drawTitle })).toContainElement(document.activeElement as HTMLElement)
  })

  it('has no axe violations with the picker open and results shown', async () => {
    mockRadicals()
    const user = userEvent.setup()
    const { container } = renderApp()
    await user.click(icon(strings.radicalPickerButton))
    await user.click(await screen.findByRole('button', { name: '亻 (person)' }))
    await screen.findByRole('list', { name: strings.radicalResultsLabel })
    expect(await axe(container)).toHaveNoViolations()
  })

  it('shows an error inside the popover when the radicals list fails to load', async () => {
    server.use(http.get(`${API_BASE}/api/v1/radicals`, () => new HttpResponse(null, { status: 500 })))
    const user = userEvent.setup()
    renderApp()
    await user.click(icon(strings.radicalPickerButton))
    const popover = screen.getByRole('dialog', { name: strings.radicalPickerHeading })
    expect(await within(popover).findByRole('alert')).toHaveTextContent(strings.error)
  })
})

describe('candidate and match spacing (R38.7, D200)', () => {
  const body = (selector: string) => {
    const i = layoutCss.indexOf(selector + ' {')
    expect(i, `${selector} rule`).toBeGreaterThanOrEqual(0)
    return layoutCss.slice(layoutCss.indexOf('{', i) + 1, layoutCss.indexOf('}', i))
  }

  it('spaces drawing pad candidates by a gap token in a wrapping grid that fills the width', () => {
    const rule = body('.kanji-grid')
    expect(rule).toMatch(/gap:\s*var\(--space-\d\)/)
    expect(rule).toMatch(/display:\s*grid/)
    expect(rule).toMatch(/grid-template-columns:\s*repeat\(auto-fill/)
  })

  it('marks the candidate list and the radical matches with the grid class', async () => {
    mockRadicals()
    const user = userEvent.setup()
    renderApp()
    await user.click(icon(strings.radicalPickerButton))
    await user.click(await screen.findByRole('button', { name: '亻 (person)' }))
    expect(await screen.findByRole('list', { name: strings.radicalResultsLabel })).toHaveClass('kanji-grid')
    await user.click(icon(strings.drawButton))
    const canvas = await screen.findByLabelText(strings.drawCanvas)
    drawPaths(canvas, nekoStrokePaths, CANVAS_SIZE / 109)
    expect(await screen.findByRole('list', { name: strings.drawCandidates }, { timeout: 30000 })).toHaveClass('kanji-grid')
  }, 60000)
})
