import { expect, test, type Page } from '@playwright/test'
import { taberuBody, taberuWord } from '../src/test/fixtures'

// R41.6, D213 (task 25): text inputs take the search's underline style; the home About link is a
// nav-style .btn-text; the pager and the alternative-search links are spaced. jsdom has no layout, so a
// headless browser measures them. The API is mocked with route interception.
const API = 'http://localhost:8080'
const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
const severalPages = { ...taberuBody, page: { size: 20, number: 1, totalElements: 60, totalPages: 3 } }

async function mockApi(page: Page) {
  await page.route(`${API}/**`, (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname)
    if (path === '/api/v1/search') return route.fulfill(json(severalPages))
    if (path === '/api/v1/lists/word-of-the-day') return route.fulfill(json({ entSeq: 1358280, tier: 'EXACT', common: true }))
    if (path.startsWith('/api/v1/vocabulary/')) return route.fulfill(json(taberuWord))
    return route.fulfill({ status: 404, ...json({ status: 404 }) })
  })
}

const token = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement('span')
    probe.style.color = `var(${n})`
    document.body.append(probe)
    const value = getComputedStyle(probe).color
    probe.remove()
    return value
  }, name)

test('R41.6: the New list name input is underlined like the search, with a gap from its label', async ({ page }) => {
  await mockApi(page)
  await page.goto('/lists')
  const input = page.getByLabel('New list name')
  await expect(input).toBeVisible()
  const cs = await input.evaluate((el) => {
    const s = getComputedStyle(el)
    return { top: s.borderTopWidth, left: s.borderLeftWidth, right: s.borderRightWidth, bottom: s.borderBottomWidth, bottomStyle: s.borderBottomStyle, color: s.color, bg: s.backgroundColor, bottomColor: s.borderBottomColor }
  })
  expect([cs.top, cs.left, cs.right]).toEqual(['0px', '0px', '0px'])
  expect(cs.bottom).not.toBe('0px')
  expect(cs.bottomStyle).toBe('solid')
  expect(cs.color).toBe(await token(page, '--ink'))
  expect(cs.bg).toBe('rgba(0, 0, 0, 0)')
  await input.focus()
  await page.waitForTimeout(400) // the rule colour transition
  expect(await input.evaluate((el) => getComputedStyle(el).borderBottomColor)).toBe(await token(page, '--accent'))
  const label = (await page.locator('label[for="new-list-name"]').boundingBox())!
  const box = (await input.boundingBox())!
  const gap = box.x >= label.x + label.width ? box.x - (label.x + label.width) : box.y - (label.y + label.height)
  expect(gap).toBeGreaterThan(0)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lists-after.png` })
})

test('R41.6: the home About link has no underline, is ink, and turns accent on hover', async ({ page }) => {
  await mockApi(page)
  await page.goto('/')
  const about = page.locator('main').getByRole('link', { name: 'About' })
  await expect(about).toBeVisible()
  expect(await about.evaluate((el) => getComputedStyle(el).textDecoration)).not.toContain('underline')
  expect(await about.evaluate((el) => getComputedStyle(el).color)).toBe(await token(page, '--ink'))
  await about.hover()
  await page.waitForTimeout(400) // the colour transition
  expect(await about.evaluate((el) => getComputedStyle(el).color)).toBe(await token(page, '--accent'))
  expect(await about.evaluate((el) => getComputedStyle(el).textDecoration)).not.toContain('underline')
})

test('R41.6: the pager and the alternative-search links are spaced apart', async ({ page }) => {
  await mockApi(page)
  await page.goto('/search?q=taberu&page=1')
  await expect(page.getByText('Page 2 of 3')).toBeVisible()
  const nav = page.locator('.results-pages')
  const prev = (await nav.getByRole('button', { name: 'Previous' }).boundingBox())!
  const text = (await nav.getByText('Page 2 of 3').boundingBox())!
  const next = (await nav.getByRole('button', { name: 'Next' }).boundingBox())!
  expect(text.x - (prev.x + prev.width)).toBeGreaterThan(0)
  expect(next.x - (text.x + text.width)).toBeGreaterThan(0)
  const english = (await page.getByRole('button', { name: 'Search as English' }).boundingBox())!
  const furigana = (await page.getByRole('button', { name: 'Furigana' }).boundingBox())!
  const apart = furigana.x >= english.x + english.width ? furigana.x - (english.x + english.width) : english.x - (furigana.x + furigana.width)
  expect(Math.max(apart, furigana.y - (english.y + english.height))).toBeGreaterThan(0)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/results-after.png` })
})
