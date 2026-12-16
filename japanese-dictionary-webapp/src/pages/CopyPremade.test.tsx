import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { openDB } from 'idb'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { App } from '../App'
import { API_BASE } from '../config'
import { getLists } from '../lists/store'
import { strings } from '../strings'
import { server } from '../test/server'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const copyButton = () => screen.findByRole('button', { name: strings.copyToMyLists })

describe('copy to my lists (R36.3)', () => {
  it('copying jlpt-n5 gives a device list with the same entries in the same order, openable from the Lists page', async () => {
    const user = userEvent.setup()
    const { container } = renderAt('/premade/jlpt-n5')
    await screen.findByRole('link', { name: '食べる' })
    expect(await axe(container)).toHaveNoViolations()
    await user.click(await copyButton())
    await screen.findByText(strings.copyDone)
    const lists = await getLists()
    expect(lists).toHaveLength(1)
    expect(lists[0].name).toBe('JLPT N5 words')
    expect(lists[0].entries).toEqual([
      { type: 'vocabulary', id: '1358280' },
      { type: 'vocabulary', id: '1000030' },
    ])
    await user.click(screen.getByRole('link', { name: strings.navLists }))
    await user.click(await screen.findByRole('link', { name: 'JLPT N5 words' }))
    expect(await screen.findByRole('link', { name: '食べる' })).toHaveAttribute('href', '/word/1358280')
  })

  it('copies a kanji list as kanji entries', async () => {
    const user = userEvent.setup()
    renderAt('/premade/joyo-grade-1')
    await user.click(await copyButton())
    await screen.findByText(strings.copyDone)
    expect((await getLists())[0].entries).toEqual([{ type: 'kanji', id: '一' }])
  })

  it('pages 100 at a time, keeps order and shows progress during a large copy', async () => {
    const sizes: string[] = []
    const total = 250
    const release: Array<() => void> = []
    server.use(
      http.get(`${API_BASE}/api/v1/lists/big`, async ({ request }) => {
        const url = new URL(request.url)
        const page = Number(url.searchParams.get('page') ?? '0')
        sizes.push(url.searchParams.get('size') ?? '')
        if (page === 1) await new Promise<void>((r) => release.push(r))
        const from = page * 100
        const content = Array.from({ length: Math.max(0, Math.min(100, total - from)) }, (_, i) => ({
          entSeq: 2000000 + from + i,
          tier: 'EXACT',
          common: false,
        }))
        return HttpResponse.json({ content, page: { size: 100, number: page, totalElements: total, totalPages: 3 } })
      }),
      http.get(`${API_BASE}/api/v1/vocabulary/:id`, () =>
        HttpResponse.json({ entSeq: 1, common: false, kanji: [], readings: ['あ'], senses: [] }),
      ),
    )
    const user = userEvent.setup()
    renderAt('/premade/big')
    await user.click(await copyButton())
    const progress = await screen.findByRole('progressbar')
    await waitFor(() => expect(progress).toHaveAttribute('aria-valuenow', '100'))
    expect(progress).toHaveAttribute('aria-valuemax', String(total))
    expect(await getLists()).toHaveLength(0)
    await waitFor(() => expect(release).toHaveLength(1))
    release[0]()
    await screen.findByText(strings.copyDone)
    expect(sizes.filter((x) => x !== '')).toEqual(['100', '100', '100'])
    const entries = (await getLists())[0].entries
    expect(entries).toHaveLength(total)
    expect(entries[0].id).toBe('2000000')
    expect(entries[249].id).toBe('2000249')
  })

  it('refuses a copy past the 100-list cap with the message and writes nothing', async () => {
    const db = await openDB('jd-lists', 1, { upgrade: (d) => void d.createObjectStore('lists', { keyPath: 'id' }) })
    for (let i = 0; i < 100; i++) await db.put('lists', { id: `l${i}`, name: `L${i}`, entries: [], createdAt: i })
    db.close()
    const user = userEvent.setup()
    renderAt('/premade/jlpt-n5')
    await user.click(await copyButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.listLimitReached)
    expect(await getLists()).toHaveLength(100)
  })

  it('refuses a copy that would pass the 50,000-entry cap and writes nothing', async () => {
    server.use(
      http.get(`${API_BASE}/api/v1/lists/huge`, ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page') ?? '0')
        const n = page < 500 ? 100 : 1
        return HttpResponse.json({
          content: Array.from({ length: n }, (_, i) => ({ entSeq: page * 100 + i + 1, tier: 'EXACT', common: false })),
          page: { size: 100, number: page, totalElements: 50_001, totalPages: 501 },
        })
      }),
      http.get(`${API_BASE}/api/v1/vocabulary/:id`, () =>
        HttpResponse.json({ entSeq: 1, common: false, kanji: [], readings: ['あ'], senses: [] }),
      ),
    )
    const user = userEvent.setup()
    renderAt('/premade/huge')
    await user.click(await copyButton())
    expect(await screen.findByRole('alert', {}, { timeout: 10000 })).toHaveTextContent(strings.entryLimitReached)
    expect(await getLists()).toHaveLength(0)
  }, 20000)
})
