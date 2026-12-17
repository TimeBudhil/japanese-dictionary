import { expect, test, type Page } from '@playwright/test'
import { taberuBody } from '../src/test/fixtures'

// N4.2 (no horizontal scroll at 360 px) and N4.3 (search page interactive in < 3 s on throttled 4G).
// The API is mocked with route interception, so no services stack is needed.
const API = 'http://localhost:8080'

const taberu = {
  entSeq: 1358280,
  common: true,
  kanji: ['食べる'],
  readings: ['たべる'],
  senses: [{ glosses: ['to eat', 'to have a meal', 'to live on (e.g. a salary)'], partsOfSpeech: ['v1', 'vt'], miscTags: [] }],
}
const neko = {
  character: '猫', codepoint: '732b', onyomi: ['ビョウ'], kunyomi: ['ねこ'], nanori: [], meanings: ['cat'],
  strokeCount: 11, grade: 8, joyo: true, oldJlpt: null, frequency: null, classicalRadical: 94, radicals: ['犬'],
  strokePaths: ['M10,20 C20,30 30,40 40,50', 'M50,20 C60,30 70,40 80,50'],
}
const tanaka = { entSeq: 5000000, kanji: ['田中'], readings: ['たなか'], nameTypes: ['family or surname'], translations: ['Tanaka'] }
const sentence = {
  id: 170682,
  japanese: '最近の猫はネズミを食べない。',
  english: "Modern cats don't eat rats.",
  segments: [
    { surface: '最近', dictionaryForm: '最近', reading: 'サイキン', entSeq: null },
    { surface: 'の', dictionaryForm: 'の', reading: 'ノ', entSeq: null },
    { surface: '猫', dictionaryForm: '猫', reading: 'ネコ', entSeq: 1467640 },
    { surface: 'は', dictionaryForm: 'は', reading: 'ハ', entSeq: null },
    { surface: 'ネズミ', dictionaryForm: 'ネズミ', reading: 'ネズミ', entSeq: null },
    { surface: 'を', dictionaryForm: 'を', reading: 'ヲ', entSeq: null },
    { surface: '食べない', dictionaryForm: '食べる', reading: 'タベナイ', entSeq: 1358280 },
  ],
}
const paged = (content: unknown[]) => ({ content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } })
const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })

async function mockApi(page: Page) {
  await page.route(`${API}/**`, (route) => {
    const { pathname } = new URL(route.request().url())
    const path = decodeURIComponent(pathname)
    if (path === '/api/v1/search') return route.fulfill(json(taberuBody))
    if (path === '/api/v1/lists/word-of-the-day') return route.fulfill(json({ entSeq: 1358280, tier: 'EXACT', common: true }))
    if (path === '/api/v1/vocabulary') return route.fulfill(json(paged([taberu])))
    if (path.startsWith('/api/v1/vocabulary/')) return route.fulfill(json(taberu))
    if (path === '/api/v1/sentences') return route.fulfill(json(paged([sentence])))
    if (path.startsWith('/api/v1/sentences/')) return route.fulfill(json(sentence))
    if (path.startsWith('/api/v1/kanji/')) return route.fulfill(json(neko))
    if (path.startsWith('/api/v1/names/')) return route.fulfill(json(tanaka))
    return route.fulfill({ status: 404, ...json({ status: 404 }) })
  })
}

const pages: { name: string; path: string; ready: RegExp | string }[] = [
  { name: 'home', path: '/', ready: 'to eat' },
  { name: 'word', path: '/word/1358280', ready: "Modern cats don't eat rats." },
  { name: 'kanji', path: `/kanji/${encodeURIComponent('猫')}`, ready: 'cat' },
  { name: 'name', path: '/name/5000000', ready: 'Tanaka' },
  { name: 'sentence', path: '/sentence/170682', ready: "Modern cats don't eat rats." },
]

test.describe('N4.2: no horizontal scroll at 360 px', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  for (const p of pages) {
    test(`${p.name} page`, async ({ page }) => {
      await mockApi(page)
      await page.goto(p.path)
      await expect(page.getByText(p.ready).first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    })
  }

  test('search page, with results', async ({ page }) => {
    await mockApi(page)
    await page.goto('/')
    await page.getByRole('searchbox').fill('taberu')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'Vocabulary' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })

  // N4.2 / D182: each tool popover sits fully on screen, below the input, and adds no horizontal scroll.
  for (const where of [{ name: 'home', path: '/' }, { name: 'search results (top bar)', path: '/search?q=taberu' }]) {
    for (const tool of ['Draw a kanji', 'Radical picker', 'Search options']) {
      test(`${tool} popover on ${where.name}`, async ({ page }) => {
        await mockApi(page)
        await page.goto(where.path)
        await page.getByRole('button', { name: tool }).click()
        const popover = page.getByRole('dialog')
        await expect(popover).toBeVisible()
        await page.waitForTimeout(300) // the open animation
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${where.name.split(' ')[0]}-${tool.split(' ')[0]}.png` })
        const box = (await popover.boundingBox())!
        const input = (await page.getByRole('searchbox').boundingBox())!
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(360)
        expect(box.y).toBeGreaterThanOrEqual(input.y + input.height)
        // Spans the width under the input, and nothing inside is clipped (the 300 px drawing canvas).
        expect(box.width).toBeGreaterThanOrEqual(340)
        expect(await popover.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
      })
    }
  }
})

// R37.4: two columns on a wide screen, one column at 700 px; below 760 px the kanji strip sits above the rows (R44.2).
for (const [width, columns] of [[1000, 2], [700, 1]] as const) {
  test(`R37.4: results rows have ${columns} column(s) at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await mockApi(page)
    await page.goto('/search?q=taberu')
    await expect(page.getByRole('heading', { name: 'Vocabulary' })).toBeVisible()
    const count = await page.locator('.entry-row').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
    expect(count).toBe(columns)
    const side = await page.locator('.results-kanji').boundingBox()
    const row = await page.locator('.entry-row').first().boundingBox()
    if (columns === 1) expect(side!.y + side!.height).toBeLessThanOrEqual(row!.y + 1)
    else expect(side!.x).toBeGreaterThan(row!.x + row!.width - 1)
  })
}

// DevTools "Slow 4G" (the stricter profile): 1.6 Mbit/s down, 750 kbit/s up, 150 ms RTT, plus 4x CPU slowdown.
test('N4.3: search page is interactive in under 3 s on throttled slow 4G', async ({ page }) => {
  await mockApi(page)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

  const start = Date.now()
  await page.goto('/')
  const box = page.getByRole('searchbox')
  await expect(box).toBeEnabled()
  await box.pressSequentially('taberu')
  await expect(box).toHaveValue('taberu')
  const elapsed = Date.now() - start
  console.log(`N4.3 time to search input enabled and accepting typing: ${elapsed} ms`)
  expect(elapsed).toBeLessThan(3000)
})

// R37.5: the reading column is 680 px wide and the kanji page puts the character beside its table.
test.describe('R37.5: reading layouts at 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  for (const p of pages.filter((x) => x.name !== 'home' && x.name !== 'kanji')) {
    test(`${p.name} page has a 680 px reading column`, async ({ page }) => {
      await mockApi(page)
      await page.goto(p.path)
      await expect(page.getByText(p.ready).first()).toBeVisible()
      const box = await page.locator('article').boundingBox()
      expect(Math.round(box?.width ?? 0)).toBe(680)
    })
  }

  test('kanji page puts the character beside its table', async ({ page }) => {
    await mockApi(page)
    await page.goto(`/kanji/${encodeURIComponent('猫')}`)
    await expect(page.getByRole('table')).toBeVisible()
    const kanji = await page.getByRole('heading', { level: 2, name: '猫' }).boundingBox()
    const table = await page.getByRole('table').boundingBox()
    expect(table!.x).toBeGreaterThan(kanji!.x + kanji!.width - 1)
    expect(Math.abs(table!.y - kanji!.y)).toBeLessThan(120)
  })
})
