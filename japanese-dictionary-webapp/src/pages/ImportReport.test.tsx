import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { getLists } from '../lists/store'
import { strings } from '../strings'
import type { RowIssue } from '../lists/importMatch'
import { messyRows } from '../test/fixtures'
import { server } from '../test/server'

async function seedEmpty(importReport?: { imported: number; issues: RowIssue[] }) {
  const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
  await db.put('lists', { id: 'a', name: 'Study', entries: [], createdAt: 0, ...(importReport && { importReport }) })
  db.close()
}

const issues: RowIssue[] = [
  { line: 2, cells: ['存在しない'], reason: 'none' },
  { line: 3, cells: ['はし', 'bridge'], reason: 'ambiguous' },
]

async function arriveWith(report?: { imported: number; issues: RowIssue[] }) {
  await seedEmpty(report)
  return render(
    <MemoryRouter initialEntries={['/lists/a']}>
      <App />
    </MemoryRouter>,
  )
}

describe('import report on the list page (R19.2, R23.3)', () => {
  it('lists each unmatched or ambiguous row with its line number and its reason', async () => {
    const { container } = await arriveWith({ imported: 2, issues })
    const report = await screen.findByRole('region', { name: strings.importReportHeading })
    const rows = within(report).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent(strings.importReportLine(2))
    expect(rows[0]).toHaveTextContent('存在しない')
    expect(rows[0]).toHaveTextContent(strings.importReasonNone)
    expect(rows[0]).not.toHaveTextContent(strings.importReasonAmbiguous)
    expect(rows[1]).toHaveTextContent(strings.importReportLine(3))
    expect(rows[1]).toHaveTextContent('はし, bridge')
    expect(rows[1]).toHaveTextContent(strings.importReasonAmbiguous)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('shows no report for a fully matched import', async () => {
    await arriveWith({ imported: 5, issues: [] })
    await screen.findByText(strings.entryCount(0))
    expect(screen.queryByRole('region', { name: strings.importReportHeading })).not.toBeInTheDocument()
    // nothing to report: no "0 rows had no single match" and nothing to dismiss either
    expect(screen.queryByText(strings.importDone(5, 0))).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.importReportDismiss })).not.toBeInTheDocument()
  })

  it('shows the summary and Dismiss when some rows were left out', async () => {
    await arriveWith({ imported: 2, issues })
    expect(await screen.findByText(strings.importDone(2, 2))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.importReportDismiss })).toBeInTheDocument()
  })

  it('shows no report when the page is opened without an import', async () => {
    await arriveWith()
    await screen.findByText(strings.entryCount(0))
    expect(screen.queryByRole('region', { name: strings.importReportHeading })).not.toBeInTheDocument()
  })

  it('an import of the messy file ends on the new list page with its report', async () => {
    server.use(http.post(`${API_BASE}/api/v1/lists/import`, () => HttpResponse.json(messyRows)))
    await seedEmpty()
    const user = userEvent.setup({ applyAccept: false })
    render(
      <MemoryRouter initialEntries={['/lists/a']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByText(strings.entryCount(0))
    await user.upload(screen.getByLabelText(strings.importFileLabel), new File(['x'], 'messy.csv', { type: 'text/csv' }))
    const report = await screen.findByRole('region', { name: strings.importReportHeading })
    const rows = within(report).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringContaining(strings.importReportLine(2)),
      expect.stringContaining(strings.importReportLine(3)),
      expect.stringContaining(strings.importReportLine(5)),
    ])
    expect(rows[1]).toHaveTextContent(strings.importReasonAmbiguous)
  })

  it('survives a reload, and Dismiss clears it for good', async () => {
    server.use(http.post(`${API_BASE}/api/v1/lists/import`, () => HttpResponse.json(messyRows)))
    await seedEmpty()
    const user = userEvent.setup({ applyAccept: false })
    const first = render(
      <MemoryRouter initialEntries={['/lists/a']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByText(strings.entryCount(0))
    await user.upload(screen.getByLabelText(strings.importFileLabel), new File(['x'], 'messy.csv', { type: 'text/csv' }))
    await screen.findByRole('region', { name: strings.importReportHeading })
    first.unmount()

    const made = (await getLists()).find((l) => l.name === 'messy')!
    const reopen = () =>
      render(
        <MemoryRouter initialEntries={[`/lists/${made.id}`]}>
          <App />
        </MemoryRouter>,
      )
    const second = reopen()
    const report = await screen.findByRole('region', { name: strings.importReportHeading })
    expect(within(report).getAllByRole('listitem')).toHaveLength(3)
    await user.click(screen.getByRole('button', { name: strings.importReportDismiss }))
    await waitFor(() => expect(screen.queryByRole('region', { name: strings.importReportHeading })).not.toBeInTheDocument())
    second.unmount()

    reopen()
    await screen.findByText(strings.entryCount(made.entries.length))
    expect(screen.queryByRole('region', { name: strings.importReportHeading })).not.toBeInTheDocument()
  })
})
