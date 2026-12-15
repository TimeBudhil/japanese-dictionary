import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'

export const searchRequests: URL[] = []

export const handlers = [
  http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
    searchRequests.push(new URL(request.url))
    return HttpResponse.json({ content: [{ type: 'vocabulary', result: { entSeq: 1358280 } }], page: { size: 20, number: 0, totalElements: 1, totalPages: 1 } })
  }),
  http.get(`${API_BASE}/api/v1/sentences/:id`, ({ params }) => {
    if (params.id !== '170682') return HttpResponse.json({ status: 404 }, { status: 404 })
    return HttpResponse.json({
      id: 170682,
      japanese: '猫は食べない',
      english: 'Cats do not eat it.',
      segments: [
        { surface: '猫', dictionaryForm: '猫', reading: 'ネコ', entSeq: 1467640 },
        { surface: 'は', dictionaryForm: 'は', reading: 'ハ', entSeq: null },
        { surface: '食べ', dictionaryForm: '食べる', reading: 'タベ', entSeq: 1358280 },
        { surface: 'ない', dictionaryForm: 'ない', reading: 'ナイ', entSeq: null },
      ],
    })
  }),
]

export const server = setupServer(...handlers)
