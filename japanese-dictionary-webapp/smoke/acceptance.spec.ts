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
