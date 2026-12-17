import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { taberuBody } from '../src/test/fixtures'

// Phase 18 task 26 (R38.8, R41.7, D214): the options popover looks like the filter chips and text inputs
// focus with an accent rule. jsdom has no layout or computed styles, so a headless browser checks them.
const API = 'http://localhost:8080'
const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
const searchUrls: string[] = []

async function mockApi(page: Page) {
  searchUrls.length = 0
  await page.route(`${API}/**`, (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/v1/search') { searchUrls.push(url.search); return route.fulfill(json(taberuBody)) }
    if (url.pathname === '/api/v1/lists/word-of-the-day') return route.fulfill(json({ entSeq: 1358280, tier: 'EXACT', common: true }))
    return route.fulfill({ status: 404, ...json({ status: 404 }) })
  })
}

async function axeViolations(page: Page) {
  await page.addScriptTag({ content: readFileSync('node_modules/axe-core/axe.min.js', 'utf8') })
  return page.evaluate(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (window as any).axe.run(document.body)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return result.violations.map((v: any) => `${v.id}: ${v.help} ${v.nodes.map((n: any) => n.target + ' ' + n.any[0]?.message).join(' ; ')}`) as string[]
  })
}

const openOptions = async (page: Page) => {
  await page.getByRole('search').getByRole('button', { name: 'Search options' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.waitForTimeout(400) // the popover's fade-in
}

test.use({ viewport: { width: 1280, height: 800 } })

for (const [name, path] of [['home', '/'], ['results', '/search?q=taberu']] as const) {
  test(`${name}: the options popover has no visible native checkbox, radio or fieldset border, and axe is clean`, async ({ page }) => {
    await mockApi(page)
    await page.goto(path)
    await openOptions(page)
    const dialog = page.getByRole('dialog')
    expect(await dialog.locator('input[type=checkbox]').count()).toBe(0)
    expect(await dialog.locator('fieldset').count()).toBe(0)
    // Each radio is clipped to 1 px: only its styled label shows.
    const radios = await dialog.locator('input[type=radio]').evaluateAll((els) =>
      els.map((e) => { const r = e.getBoundingClientRect(); return r.width <= 1 && r.height <= 1 }))
    expect(radios).toEqual([true, true, true])
    expect(await axeViolations(page)).toEqual([])
    if (name === 'results' && process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/options-restyled.png` })
  })
}

test('the type buttons look like the filter chips, mark active, and English reruns the search (R38.4)', async ({ page }) => {
  await mockApi(page)
  await page.goto('/search?q=taberu')
  await openOptions(page)
  const look = (loc: ReturnType<Page['locator']>) => loc.evaluate((e) => {
    const s = getComputedStyle(e)
    return [s.borderTopWidth, s.borderTopStyle, s.borderTopColor, s.borderTopLeftRadius, s.paddingTop, s.paddingLeft].join('|')
  })
  const popoverNames = page.getByRole('dialog').getByRole('button', { name: 'Names' })
  const chipNames = page.locator('.type-chips').getByRole('button', { name: 'Names' })
  expect(await look(popoverNames)).toBe(await look(chipNames))
  await popoverNames.click()
  await page.waitForTimeout(400)
  await expect(popoverNames).toHaveAttribute('aria-pressed', 'true')
  const accent = await page.evaluate(() => { const p = document.createElement('i'); p.style.color = 'var(--accent)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c })
  expect(await popoverNames.evaluate((e) => getComputedStyle(e).borderTopColor)).toBe(accent)
  await page.getByRole('dialog').getByText('English', { exact: true }).click()
  await expect.poll(() => searchUrls.at(-1)).toContain('lang=en')
  await expect(page.getByRole('dialog').getByRole('radio', { name: 'English' })).toBeChecked()
})

test('keyboard only: Tab reaches the type buttons and the language control; Space and Enter pick', async ({ page }) => {
  await mockApi(page)
  await page.goto('/search?q=taberu')
  await openOptions(page)
  const dialog = page.getByRole('dialog')
  const names = dialog.getByRole('button', { name: 'Names' })
  await names.focus()
  await page.keyboard.press('Space')
  await expect(names).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Enter')
  await expect(names).toHaveAttribute('aria-pressed', 'false')
  await dialog.getByRole('button', { name: 'Sentences' }).focus()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('radio', { name: 'Auto' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('radio', { name: 'Japanese' })).toBeChecked()
})

test('a focused New list name input has no outline box and a 2 px accent bottom rule (R41.7)', async ({ page }) => {
  await mockApi(page)
  await page.goto('/lists')
  const input = page.getByLabel('New list name')
  await input.focus()
  await page.waitForTimeout(400)
  const cs = await input.evaluate((e) => { const s = getComputedStyle(e); return { outline: s.outlineStyle, ow: s.outlineWidth, bw: s.borderBottomWidth, bc: s.borderBottomColor } })
  const accent = await page.evaluate(() => { const p = document.createElement('i'); p.style.color = 'var(--accent)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c })
  expect(cs.outline === 'none' || cs.ow === '0px').toBe(true)
  expect(cs.bw).toBe('2px')
  expect(cs.bc).toBe(accent)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/input-focus.png` })
})
