import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// Phase 18 task 24: the options popover's inputs have size on home and results (R38.4), and a
// greyed radical is easy to see (R39.3, D213). jsdom has no layout, so these run in a browser.
const API = 'http://localhost:8080'
const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })

async function mockApi(page: Page) {
  await page.route(`${API}/**`, (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/v1/lists/word-of-the-day') return route.fulfill(json({ entSeq: 1358280, tier: 'EXACT', common: true }))
    if (url.pathname === '/api/v1/radicals') {
      const picked = url.searchParams.getAll('selected').length > 0
      return route.fulfill(json([
        { strokeCount: 2, radicals: [
          { character: '化', kanjiCount: 40, available: true },
          { character: '口', kanjiCount: 90, available: !picked },
        ] },
      ]))
    }
    if (url.pathname === '/api/v1/kanji') return route.fulfill(json({ content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }))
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

const inputSizes = (page: Page) =>
  // The inputs and their labels: a label clipped to 1 px hides its input even when the input has size.
  page.getByRole('dialog').locator('input[type=checkbox], input[type=radio], label').evaluateAll((els) =>
    els.map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height } }))

const seen: Record<string, { w: number; h: number }[]> = {}

test.use({ viewport: { width: 1280, height: 800 } })

for (const [name, path] of [['home', '/'], ['results', '/search?q=sake']] as const) {
  test(`options popover on ${name} shows its checkboxes and radios`, async ({ page }) => {
    await mockApi(page)
    await page.goto(path)
    await page.getByRole('search').getByRole('button', { name: 'Search options' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    const sizes = await inputSizes(page)
    seen[name] = sizes
    expect(sizes).toHaveLength(14)
    for (const s of sizes) {
      expect(s.w).toBeGreaterThan(2)
      expect(s.h).toBeGreaterThan(2)
    }
    await page.waitForTimeout(400) // the popover's fade-in (D182) would skew axe's contrast check
    expect(await axeViolations(page)).toEqual([])
    if (name === 'home') await page.screenshot({ path: process.env.SHOT ?? 'test-results/home-options-after.png' })
  })
}

test('a greyed radical is faint, borderless and not-allowed', async ({ page }) => {
  await mockApi(page)
  await page.goto('/')
  await page.getByRole('search').getByRole('button', { name: 'Radical picker' }).click()
  await page.getByRole('button', { name: '亻 (person)' }).click()
  const grey = page.locator('.radical-cell:disabled').first()
  await expect(grey).toBeVisible()
  const style = await grey.evaluate((e) => {
    const c = getComputedStyle(e)
    return { opacity: Number(c.opacity), border: c.borderTopWidth, cursor: c.cursor }
  })
  expect(style.opacity).toBeLessThanOrEqual(0.3)
  expect(style.border).toBe('0px')
  expect(style.cursor).toBe('not-allowed')
  expect(await axeViolations(page)).toEqual([])
})

test('the options popover on home matches the one on a results page', () => {
  expect(seen.home).toBeDefined()
  expect(seen.home).toEqual(seen.results)
})
