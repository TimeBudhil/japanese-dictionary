import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'

export const searchRequests: URL[] = []

export const handlers = [
  http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
    searchRequests.push(new URL(request.url))
    return HttpResponse.json({ content: [{ type: 'vocabulary', result: { entSeq: 1358280 } }], page: { size: 20, number: 0, totalElements: 1, totalPages: 1 } })
  }),
]

export const server = setupServer(...handlers)
