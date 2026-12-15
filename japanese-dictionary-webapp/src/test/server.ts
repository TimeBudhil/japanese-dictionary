import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'
import { taberuBody } from './fixtures'

export const searchRequests: URL[] = []

export const handlers = [
  http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
    searchRequests.push(new URL(request.url))
    return HttpResponse.json(taberuBody)
  }),
]

export const server = setupServer(...handlers)
