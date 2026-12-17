import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { nekoStrokePaths } from '../src/test/nekoStrokes'
import { samplePath } from '../src/test/strokes'

// Phase 18 task 07: axe with each tool popover open (N4.1) and the drawing pad's candidate grid at
// 360 px (R38.7). The API is mocked with route interception, including the radicals list.
const API = 'http://localhost:8080'
const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
const kanji = (character: string, strokeCount: number) => ({
  character, onyomi: [], kunyomi: [], meanings: [], strokeCount, grade: null, joyo: true, frequency: null,
})

async function mockApi(page: Page) {
  await page.route(`${API}/**`, (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/api/v1/lists/word-of-the-day') return route.fulfill(json({ entSeq: 1358280, tier: 'EXACT', common: true }))
    if (pathname === '/api/v1/radicals') {
      const picked = new URL(route.request().url()).searchParams.getAll('selected')
      const available = (c: string) => picked.length === 0 || picked.includes(c) || c === '木'
      return route.fulfill(json([
        { strokeCount: 2, radicals: [{ character: '化', kanjiCount: 40, available: available('化') }] },
        { strokeCount: 4, radicals: [{ character: '木', kanjiCount: 300, available: available('木') }] },
      ]))
    }
    if (pathname === '/api/v1/kanji') {
      const content = [kanji('休', 6), kanji('体', 7)]
      return route.fulfill(json({ content, page: { size: 20, number: 0, totalElements: 2, totalPages: 1 } }))
    }
    return route.fulfill({ status: 404, ...json({ status: 404 }) })
  })
}

async function axeViolations(page: Page) {
  await page.addScriptTag({ content: readFileSync('node_modules/axe-core/axe.min.js', 'utf8') })
  return page.evaluate(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (window as any).axe.run(document.body)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return result.violations.map((v: any) => `${v.id}: ${v.help}`) as string[]
  })
}

test.use({ viewport: { width: 360, height: 740 } })

test('axe is clean with each popover open, and the candidates wrap into a grid', async ({ page }) => {
  await mockApi(page)
  await page.goto('/')
  const search = page.getByRole('search')

  await search.getByRole('button', { name: 'Search options' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await search.getByRole('button', { name: 'Radical picker' }).click()
  await page.getByRole('button', { name: '亻 (person)' }).click()
  await expect(page.getByRole('button', { name: '休' })).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await search.getByRole('button', { name: /draw/i }).click()
  const canvas = page.locator('#drawing-pad-canvas')
  await expect(canvas).toBeVisible()
  const box = (await canvas.boundingBox())!
  const scale = box.width / 109
  for (const d of nekoStrokePaths) {
    const [first, ...rest] = samplePath(d)
    await page.mouse.move(box.x + first[0] * scale, box.y + first[1] * scale)
    await page.mouse.down()
    for (const [x, y] of rest) await page.mouse.move(box.x + x * scale, box.y + y * scale)
    await page.mouse.up()
  }
  const buttons = page.getByRole('list', { name: 'Candidate kanji' }).getByRole('button')
  await expect(buttons).toHaveCount(10, { timeout: 30000 })
  expect(await axeViolations(page)).toEqual([])

  const rects = await buttons.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))
  const rows = new Set(rects.map((r) => Math.round(r.top)))
  expect(rows.size).toBeGreaterThanOrEqual(2)
  for (const [i, a] of rects.entries()) {
    for (const b of rects.slice(i + 1)) {
      const apart = a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top
      expect(apart, 'no two candidate buttons touch').toBe(true)
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

// Phase 18 task 17: the wide radical picker (R39.4, D206).
const manyGroups = Array.from({ length: 12 }, (_, i) => ({
  strokeCount: i + 1,
  radicals: Array.from({ length: 30 }, (_, j) => ({ character: String.fromCodePoint(0x4e00 + i * 30 + j), kanjiCount: 5, available: true })),
}))

async function openPickerWithMatches(page: Page) {
  await mockApi(page)
  await page.route((url) => url.origin === API && url.pathname === '/api/v1/radicals', (route) => route.fulfill(json(manyGroups)))
  await page.goto('/')
  await page.getByRole('search').getByRole('button', { name: 'Radical picker' }).click()
  await page.getByRole('group', { name: '1 stroke' }).getByRole('button').first().click()
  await expect(page.getByRole('list', { name: 'Matching kanji' }).getByRole('button', { name: '休' })).toBeVisible()
}

test.describe('radical picker layout', () => {
  test('at 1280 px the popover is about 670 px wide, matches above, one row per stroke count', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await openPickerWithMatches(page)
    const box = (await page.getByRole('dialog').boundingBox())!
    expect(Math.abs(box.width - 670)).toBeLessThanOrEqual(4)
    const matches = (await page.locator('.radical-matches').boundingBox())!
    const groups = (await page.locator('.radical-groups').boundingBox())!
    expect(matches.y + matches.height).toBeLessThanOrEqual(groups.y)
    const tops = await page.locator('.radical-groups [role=group]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(tops.length)
  })

  test('at 360 px scrolling the radicals leaves the matches where they are', async ({ page }) => {
    await openPickerWithMatches(page)
    const dialog = (await page.getByRole('dialog').boundingBox())!
    expect(dialog.width).toBeLessThanOrEqual(360)
    const before = await page.getByRole('list', { name: 'Matching kanji' }).getByRole('button', { name: '休' }).boundingBox()
    const scrolled = await page.locator('.radical-groups').evaluate((el) => {
      el.scrollTop = el.scrollHeight
      return { top: el.scrollTop, scrollable: el.scrollHeight > el.clientHeight }
    })
    expect(scrolled.scrollable).toBe(true)
    expect(scrolled.top).toBeGreaterThan(0)
    expect(await page.getByRole('list', { name: 'Matching kanji' }).getByRole('button', { name: '休' }).boundingBox()).toEqual(before)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
})
