import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { API_BASE } from '../config'
import { taberuBody } from './fixtures'

export const searchRequests: URL[] = []

export const handlers = [
  http.get(`${API_BASE}/api/v1/lists/word-of-the-day`, () =>
    HttpResponse.json({ entSeq: 1358280, tier: 'EXACT', common: true }),
  ),
  http.get(`${API_BASE}/api/v1/vocabulary/1358280`, () =>
    HttpResponse.json({
      entSeq: 1358280,
      common: true,
      kanji: ['食べる'],
      readings: ['たべる'],
      senses: [{ glosses: ['to eat'], partsOfSpeech: ['v1'], miscTags: [] }],
    }),
  ),
  http.get(`${API_BASE}/api/v1/search`, ({ request }) => {
    searchRequests.push(new URL(request.url))
    return HttpResponse.json(taberuBody)
  }),
  http.get(`${API_BASE}/api/v1/sentences/:id`, ({ params }) => {
    if (params.id !== '170682') return HttpResponse.json({ status: 404 }, { status: 404 })
    return HttpResponse.json({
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
    })
  }),
]

export const server = setupServer(...handlers)
