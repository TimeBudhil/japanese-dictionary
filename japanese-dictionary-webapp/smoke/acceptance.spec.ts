import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// D162: search taberu, open 食べる, see example sentences, toggle furigana, see the word of the day.
// No mocks: the web app talks to the services on :8080, which read the loaded dictionary.
test('a learner searches taberu, opens 食べる and reads it with sentences and furigana', async ({ page }) => {
  await page.goto('/')

  // The home page shows a word of the day (not which word: the full load picks by date).
  const wotd = page.getByRole('region', { name: 'Word of the day' })
  await expect(wotd.getByRole('link')).toBeVisible()

  // Search taberu and open 食べる.
  await page.getByRole('searchbox').fill('taberu')
  await page.keyboard.press('Enter')
  // The result link's text carries ruby readings, so find 食べる by its JMdict entry id 1358280.
  await page.locator('a[href="/word/1358280"]').first().click()
  await expect(page).toHaveURL(/\/word\/\d+/)
  await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: '食' }).first()).toBeVisible()

  // The page lists example sentences.
  const sentences = page.getByRole('heading', { name: 'Example sentences' })
  await expect(sentences).toBeVisible()
  await expect(page.getByText('No example sentences for this word.')).toHaveCount(0)
  await expect(page.getByText('Could not load example sentences.')).toHaveCount(0)
  await expect(page.locator('a[href^="/sentence/"]').first()).toBeVisible()

  // Furigana is shown by default; the toggle hides then shows the readings.
  const toggle = page.getByRole('button', { name: 'Furigana' })
  const readings = page.locator('article h2 rt')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(readings.first()).toBeVisible()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(readings).toHaveCount(0)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(readings.first()).toBeVisible()
})

// D170: search 私は学生です, see the breakdown, open 学生, add it to a new list, export CSV and find 学生 in it.
test('a learner breaks down 私は学生です, adds 学生 to a new list and exports it as CSV', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('私は学生です')
  await page.keyboard.press('Enter')

  // The breakdown row lists the words of the search; 学生 is JMdict entry 1206900.
  const breakdown = page.getByRole('list', { name: 'Words in your search' })
  await expect(breakdown).toBeVisible()
  await breakdown.locator('a[href="/word/1206900"]').click()
  await expect(page).toHaveURL(/\/word\/1206900/)

  // Add it to a brand-new list.
  await page.getByRole('button', { name: 'Add to list' }).click()
  await page.getByLabel('New list name').fill('Smoke list')
  await page.getByRole('button', { name: 'Create list and add' }).click()
  await expect(page.getByText('Added to Smoke list.')).toBeVisible()

  // Open the list and export it as CSV.
  await page.getByRole('link', { name: 'Lists' }).first().click()
  await page.getByRole('link', { name: 'Smoke list' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('Smoke list.csv')
  const path = await file.path()
  const csv = readFileSync(path, 'utf8')
  expect(csv).toContain('学生')
})
