import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'
import { sentence170682, taberuBody, taberuWord } from './fixtures'

export const searchRequests: URL[] = []

export const handlers = [
  http.get(`${API_BASE}/api/v1/lists/word-of-the-day`, () =>
    HttpResponse.json({ entSeq: 1358280, tier: 'EXACT', common: true }),
  ),
  http.get(`${API_BASE}/api/v1/vocabulary/1358280`, () => HttpResponse.json(taberuWord)),
  http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
    searchRequests.push(new URL(request.url))
    return HttpResponse.json(taberuBody)
  }),
  http.get(`${API_BASE}/api/v1/sentences/:id`, ({ params }) => {
    if (params.id !== '170682') return HttpResponse.json({ status: 404 }, { status: 404 })
    return HttpResponse.json(sentence170682)
  }),
]

export const server = setupServer(...handlers)
