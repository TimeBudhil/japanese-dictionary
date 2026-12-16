import { setupServer } from 'msw/node'
import { delay, http, HttpResponse } from 'msw'
import { API_BASE } from '../config'
import {
  japaneseBody,
  japaneseTaberuBody,
  parseTaberu,
  parseWatashiWaGakusei,
  jlptN5Pages,
  joyoGrade1Page,
  nekoKanji,
  nomuWord,
  exportedCsv,
  importedRows,
  knownWord,
  hashiBridge,
  hashiChopsticks,
  hashiru,
  premadeCatalogue,
  retiredWord,
  sakuraName,
  sentence170682,
  sentence170682Summary,
  sentence193344,
  shokuKanji,
  taberuBody,
  taberuWord,
  tanakaName,
} from './fixtures'

/** The batch id reads cap (D177, D28): 101 ids is a 400 problem detail. */
const MAX_BATCH = 100

/** A batch read as the services answer it: the known items in the requested order, unknown ids left out. */
function batchHandler<T>(path: string, param: string, known: Map<string, T>, split: (raw: string) => string[]) {
  return http.get(`${API_BASE}${path}`, async ({ request }) => {
    const raw = new URL(request.url).searchParams.get(param)
    if (raw === null) return undefined
    await holdRequest()
    const keys = split(raw)
    if (keys.length > MAX_BATCH) {
      return HttpResponse.json({ status: 400, title: 'Bad Request', detail: `${param} takes at most ${MAX_BATCH}.` }, { status: 400 })
    }
    return HttpResponse.json([...new Set(keys)].map((k) => known.get(k)).filter((x): x is T => x !== undefined))
  })
}

const byComma = (raw: string) => raw.split(',')
const byCharacter = (raw: string) => [...raw].filter((c) => c !== ',')

/** Requests the import lookups hold open at once; the tests read `peak` to prove the cap of 4 (D176). */
export const inFlight = { now: 0, peak: 0 }

async function holdRequest() {
  inFlight.now += 1
  inFlight.peak = Math.max(inFlight.peak, inFlight.now)
  await delay(4)
  inFlight.now -= 1
}

/** The vocabulary text search as the services answer it: exact hits first, then prefix hits (D28). */
function vocabularyQuery(q: string) {
  const known = /^単語(\d+)$/.exec(q)
  if (known && Number(known[1]) >= 1 && Number(known[1]) <= 100) return [knownWord(Number(known[1]))]
  if (q === 'はし') return [hashiBridge, hashiChopsticks, hashiru]
  if (q === '食べ') return [taberuWord]
  if (q === '食べる') return [taberuWord]
  return []
}

export const searchRequests: URL[] = []
export const parseRequests: string[] = []

/** Every body posted to the export endpoint, parsed. */
export const exportRequests: { format: string; entries: { type: string; id: string }[]; fields: Record<string, string[]>; backFields?: Record<string, string[]> }[] = []

/** The file names posted to the import endpoint. */
export const importRequests: string[] = []

export const handlers = [
  http.get(`${API_BASE}/api/v1/vocabulary`, async ({ request }) => {
    const q = new URL(request.url).searchParams.get('q')
    if (q === null) return undefined
    await holdRequest()
    const content = vocabularyQuery(q)
    return HttpResponse.json({ content, page: { size: 100, number: 0, totalElements: content.length, totalPages: 1 } })
  }),
  batchHandler('/api/v1/vocabulary', 'ids', new Map([['1358280', taberuWord], ['1000040', retiredWord], ['1000030', nomuWord]]), byComma),
  batchHandler('/api/v1/kanji', 'chars', new Map([['猫', nekoKanji], ['食', shokuKanji], ['一', joyoGrade1Page.content[0] as unknown as typeof nekoKanji]]), byCharacter),
  batchHandler('/api/v1/names', 'ids', new Map([['5002725', sakuraName], ['5543705', tanakaName]]), byComma),
  batchHandler(
    '/api/v1/sentences',
    'ids',
    new Map([['193344', sentence193344], ['170682', sentence170682Summary]]),
    byComma,
  ),
  http.get(`${API_BASE}/api/v1/lists/word-of-the-day`, () =>
    HttpResponse.json({ entSeq: 1358280, tier: 'EXACT', common: true }),
  ),
  http.get(`${API_BASE}/api/v1/lists`, () => HttpResponse.json(premadeCatalogue)),
  http.get(`${API_BASE}/api/v1/lists/:slug`, ({ params, request }) => {
    const page = Number(new URL(request.url).searchParams.get('page') ?? '0')
    if (params.slug === 'jlpt-n5') return HttpResponse.json(jlptN5Pages[page] ?? jlptN5Pages[1])
    if (params.slug === 'joyo-grade-1') return HttpResponse.json(joyoGrade1Page)
    return HttpResponse.json({ status: 404 }, { status: 404 })
  }),
  http.get(`${API_BASE}/api/v1/vocabulary/1000030`, () => HttpResponse.json(nomuWord)),
  http.get(`${API_BASE}/api/v1/vocabulary/1000040`, () => HttpResponse.json(retiredWord)),
  http.get(`${API_BASE}/api/v1/vocabulary/1358280`, () => HttpResponse.json(taberuWord)),
  http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
    searchRequests.push(new URL(request.url))
    const q = new URL(request.url).searchParams.get('q') ?? ''
    if (q === '食べる') return HttpResponse.json(japaneseTaberuBody)
    if (q === '私は学生です') return HttpResponse.json(japaneseBody(q))
    return HttpResponse.json(taberuBody)
  }),
  http.post(`${API_BASE}/api/v1/parse`, async ({ request }) => {
    const { text } = (await request.json()) as { text: string }
    parseRequests.push(text)
    return HttpResponse.json(text === '食べる' ? parseTaberu : parseWatashiWaGakusei)
  }),
  http.post(`${API_BASE}/api/v1/lists/export`, async ({ request }) => {
    const body = (await request.json()) as (typeof exportRequests)[number]
    exportRequests.push(body)
    const rows = body.entries.map((e) => `${e.type},${e.id},x`).join('\r\n')
    const text = body.entries.length > 4 ? `\uFEFFtype,id,word\r\n${rows}\r\n` : exportedCsv
    return new HttpResponse(text, {
      headers: {
        'Content-Type':
          body.format === 'apkg'
            ? 'application/apkg'
            : body.format === 'tsv'
              ? 'text/tab-separated-values;charset=UTF-8'
              : 'text/csv;charset=UTF-8',
      },
    })
  }),
  http.post(`${API_BASE}/api/v1/lists/import`, async ({ request }) => {
    // request.formData() builds jsdom-incompatible Files, so read the part's file name from the raw body.
    const name = /name="file"; filename="([^"]*)"/.exec(await request.text())?.[1] ?? ''
    importRequests.push(name)
    if (!/\.(csv|tsv|apkg)$/.test(name)) {
      return HttpResponse.json({ status: 400, title: 'Bad Request', detail: 'Unsupported file type.' }, { status: 400 })
    }
    return HttpResponse.json(importedRows)
  }),
  http.get(`${API_BASE}/api/v1/sentences/:id`, ({ params }) => {
    if (params.id !== '170682') return HttpResponse.json({ status: 404 }, { status: 404 })
    return HttpResponse.json(sentence170682)
  }),
]

export const server = setupServer(...handlers)
