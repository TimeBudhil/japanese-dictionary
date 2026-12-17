import { expect, test } from '@playwright/test'
import { taberuBody } from '../src/test/fixtures'

// R37.1 and R37.2 in a real browser at 1280 px. The API is mocked with route interception.
const API = 'http://localhost:8080'
const taberu = {
  entSeq: 1358280, common: true, kanji: ['食べる'], readings: ['たべる'],
  senses: [{ glosses: ['to eat'], partsOfSpeech: ['v1'], miscTags: [] }],
}
const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })

test('home shows only the seal, the search and the word of the day; the input glides into the bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.route(`${API}/**`, (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname)
    if (path === '/api/v1/search') return route.fulfill(json(taberuBody))
    if (path === '/api/v1/lists/word-of-the-day') return route.fulfill(json({ entSeq: 1358280, tier: 'EXACT', common: true }))
    if (path.startsWith('/api/v1/vocabulary/')) return route.fulfill(json(taberu))
    return route.fulfill({ status: 404, ...json({ status: 404 }) })
  })
  await page.goto('/')
  await expect(page.getByRole('link', { name: '食べる' })).toBeVisible()

  const visible = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((e) => e.checkVisibility() && e.getBoundingClientRect().width > 2)
      .filter((e) => e.matches('a, button, input, summary, nav, h2'))
      .map((e) => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim()),
  )
  expect(visible).toEqual(['Dictionary home', 'INPUT', 'Draw a kanji', 'Radical picker', 'Search options', 'Word of the day', '食べる', 'About'])

  const input = page.getByRole('searchbox')
  const box = await input.boundingBox()
  expect(box!.width).toBeGreaterThan(500)
  await input.evaluate((el) => ((el as HTMLElement & { marker?: string }).marker = 'same'))
  await input.fill('taberu')
  await input.press('Enter')
  await expect(page.getByRole('heading', { name: 'Vocabulary' })).toBeVisible()
  await page.waitForTimeout(600)
  const after = await page.locator('header.bar').getByRole('searchbox').evaluate((el) => (el as HTMLElement & { marker?: string }).marker)
  expect(after).toBe('same')
  const small = await input.boundingBox()
  expect(small!.width).toBeLessThan(400)
  expect(small!.y).toBeLessThan(60)
})
