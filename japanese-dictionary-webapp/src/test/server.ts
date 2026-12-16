import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'
import { japaneseBody, japaneseTaberuBody, parseTaberu, parseWatashiWaGakusei, sentence170682, taberuBody, taberuWord } from './fixtures'

export const searchRequests: URL[] = []
export const parseRequests: string[] = []

export const handlers = [
  http.get(`${API_BASE}/api/v1/lists/word-of-the-day`, () =>
    HttpResponse.json({ entSeq: 1358280, tier: 'EXACT', common: true }),
  ),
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
  http.get(`${API_BASE}/api/v1/sentences/:id`, ({ params }) => {
    if (params.id !== '170682') return HttpResponse.json({ status: 404 }, { status: 404 })
    return HttpResponse.json(sentence170682)
  }),
]

export const server = setupServer(...handlers)
