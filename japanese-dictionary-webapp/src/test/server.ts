import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'
import { joyoGrade1Page, jlptN5Pages, nomuWord, premadeCatalogue, sentence170682, taberuBody, taberuWord } from './fixtures'

export const searchRequests: URL[] = []

export const handlers = [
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
