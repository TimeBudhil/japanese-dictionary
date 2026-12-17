import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { strings } from '../strings'

const css = readFileSync('src/pages/Rows.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function seedList() {
  const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
  await db.put('lists', { id: 'a', name: 'Verbs', createdAt: 0, entries: [{ type: 'kanji', id: '食' }] })
  db.close()
}

describe('History and Lists rows (R45.1, D207)', () => {
  it('history entries are marker-free rows with the query as a link', async () => {
    localStorage.setItem('searchHistory', JSON.stringify(['食べる']))
    renderAt('/history')
    const list = await screen.findByRole('list', { name: strings.historyListLabel })
    expect(list).toHaveClass('rows')
    const row = within(list).getByRole('listitem')
    expect(within(row).getByRole('link', { name: '食べる' })).toHaveClass('row-main')
  })

  it('list rows hold the name, a quiet count and Rename and Delete as .btn-text in the actions group', async () => {
    await seedList()
    renderAt('/lists')
    const row = (await screen.findByRole('link', { name: 'Verbs' })).closest('li')!
    expect(row.closest('ul')).toHaveClass('rows')
    expect(within(row).getByText(strings.entryCount(1))).toHaveClass('row-meta')
    const actions = row.querySelector('.row-actions')!
    for (const name of [strings.renameList('Verbs'), strings.deleteList('Verbs')]) {
      const b = within(actions as HTMLElement).getByRole('button', { name })
      expect(b).toHaveClass('btn-text')
    }
  })

  it('the stylesheet gives rows no marker, a bottom rule, quiet meta, accent on hover and actions at the right', () => {
    const rule = (sel: string) => css.split('}').find((b) => b.split('{')[0].trim() === sel) ?? ''
    expect(rule('.rows')).toMatch(/list-style:\s*none/)
    expect(rule('.rows li')).toMatch(/border-bottom:[^;]*var\(--rule\)/)
    expect(rule('.rows .row-meta')).toMatch(/color:\s*var\(--quiet\)/)
    expect(rule('.rows li:hover .row-main')).toMatch(/color:\s*var\(--accent\)/)
    expect(rule('.rows .row-actions')).toMatch(/margin-left:\s*auto/)
  })
})

describe('premade and restore controls (R45.2)', () => {
  it('Browse premade lists is a .btn link', async () => {
    renderAt('/lists')
    expect(await screen.findByRole('link', { name: strings.browsePremade })).toHaveClass('btn')
  })

  it('the restore control is a .btn label over a visually hidden, still focusable file input', async () => {
    renderAt('/lists')
    const input = (await screen.findByLabelText(strings.restoreFile)) as HTMLInputElement
    expect(input).toHaveAttribute('id', 'restore-file')
    expect(input).toHaveAttribute('accept', 'application/json,.json')
    expect(input).not.toHaveAttribute('hidden')
    expect(input).toHaveClass('visually-hidden')
    const label = input.closest('label')!
    expect(label).toHaveClass('btn')
    expect(label).toHaveAttribute('for', 'restore-file')
    const globalCss = readFileSync('src/tokens.css', 'utf8')
    expect(globalCss).toMatch(/\.visually-hidden\s*{[^}]*clip-path:\s*inset\(50%\)/)
    expect(globalCss).not.toMatch(/\.visually-hidden\s*{[^}]*display:\s*none/)
    expect(css).toMatch(/\.btn:focus-within\s*{[^}]*outline:[^;]*var\(--accent\)/)
  })

  it('Tab reaches the file input and the premade link has no underline', async () => {
    const user = userEvent.setup()
    renderAt('/lists')
    const input = await screen.findByLabelText(strings.restoreFile)
    for (let i = 0; i < 20 && document.activeElement !== input; i++) await user.tab()
    expect(input).toHaveFocus()
    expect(css).toMatch(/a\.btn\s*{[^}]*text-decoration:\s*none/)
  })

  it('the Lists page with both controls has no axe violations', async () => {
    const { container } = renderAt('/lists')
    await screen.findByLabelText(strings.restoreFile)
    expect(await axe(container)).toHaveNoViolations()
  })
})
