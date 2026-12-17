import { useEffect, useState } from 'react'
import { search, type SearchResponse } from '../api'
import { searchUrl, type SearchParams, type SearchType } from '../searchQuery'
import { strings } from '../strings'
import { typeOptions } from './TypeChips'

const LOADING_DELAY_MS = 1000

/**
 * What a results page asks for (R44.4, D210). The main column holds the selected types other than
 * kanji, or vocabulary when none is picked; the kanji column asks for the first kanji of the same
 * query when kanji is selected or nothing is, and never for tags (D126).
 */
export function columnPlan(params: SearchParams) {
  const rest = params.types.filter((t) => t !== 'kanji')
  const kanjiOnly = params.types.length > 0 && rest.length === 0
  const hasTags = params.tags.length > 0
  const mainTypes: SearchType[] = kanjiOnly ? params.types : rest.length > 0 ? rest : hasTags ? [] : ['vocabulary']
  const wantsKanji = !hasTags && (params.types.length === 0 || params.types.includes('kanji'))
  const only = mainTypes.length === 1 ? typeOptions.find((o) => o.value === mainTypes[0]) : undefined
  return {
    main: { ...params, types: mainTypes },
    kanji: wantsKanji && !kanjiOnly ? { ...params, types: ['kanji' as SearchType] } : null,
    kanjiOnly,
    /** What the main column holds, for its 'no more' line. */
    mainLabel: only ? only.label.toLowerCase() : strings.resultsLabel,
  }
}

type Outcome = { key: string; response: SearchResponse } | { key: string; error: true }
type Plan = ReturnType<typeof columnPlan>

/**
 * Runs the main and kanji requests of a plan. A result belongs to the request that asked for it;
 * a stale one reads as loading. `kanjiSettled` is true once the kanji request ended, or when none is made.
 */
export function useSearchColumns(plan: Plan, page: number, enabled: boolean) {
  const mainKey = searchUrl(plan.main, page)
  const kanjiKey = plan.kanji ? searchUrl(plan.kanji, page) : ''
  const [main, setMain] = useState<Outcome | null>(null)
  const [kanji, setKanji] = useState<{ key: string; response: SearchResponse | null } | null>(null)
  const [slowKey, setSlowKey] = useState('')

  useEffect(() => {
    if (!enabled) return
    let live = true
    const timer = setTimeout(() => live && setSlowKey(mainKey), LOADING_DELAY_MS)
    search(plan.main, page)
      .then((response) => live && setMain({ key: mainKey, response }))
      .catch(() => live && setMain({ key: mainKey, error: true }))
      .finally(() => clearTimeout(timer))
    return () => {
      live = false
      clearTimeout(timer)
    }
    // plan and page are fully described by mainKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainKey, enabled])

  useEffect(() => {
    if (!plan.kanji || !enabled) return
    let live = true
    search(plan.kanji, page)
      .then((response) => live && setKanji({ key: kanjiKey, response }))
      .catch(() => live && setKanji({ key: kanjiKey, response: null }))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kanjiKey, enabled])

  const current = main?.key === mainKey ? main : null
  const kanjiCurrent = kanji?.key === kanjiKey ? kanji : null
  return {
    current,
    slow: !current && slowKey === mainKey,
    kanji: kanjiCurrent?.response ?? null,
    kanjiSettled: !plan.kanji || kanjiCurrent !== null,
  }
}
