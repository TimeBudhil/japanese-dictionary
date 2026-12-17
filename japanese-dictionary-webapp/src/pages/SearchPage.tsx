import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { parseText, search, type ParsedWord, type SearchResponse } from '../api'
import './Results.css'
import { FuriganaToggle } from './Furigana'
import { EntryRow, useResultFurigana } from './ResultRows'
import { paramsFromUrl, searchUrl, type SearchParams, type SearchType } from '../searchQuery'
import { strings } from '../strings'
import { typeOptions } from './SearchFilters'
import { RubyText, fitToSurface } from './Furigana'

const LOADING_DELAY_MS = 1000
/** A parse slower than this is dropped, so the row stays hidden (D174). */
const PARSE_TIMEOUT_MS = 3000

type Breakdown = { key: string; words: ParsedWord[] }

/** The words of a Japanese search, each with furigana and linked to its word page (R35.2, D165, D174). */
function BreakdownRow({ words }: { words: ParsedWord[] }) {
  const { pathname, search } = useLocation()
  return (
    <ul className="breakdown-row" aria-label={strings.breakdownLabel} lang="ja">
      {words.map((w, i) => {
        const text = <RubyText segments={fitToSurface(w.surface, w.furigana ?? [])} shown />
        return <li key={i}>{w.entSeq === null ? text : (
            <Link to={`/word/${w.entSeq}`} state={{ from: `${pathname}${search}` }}>
              {text}
            </Link>
          )}</li>
      })}
    </ul>
  )
}

/** Multi-select type chips; they rebuild the URL, which the layout's type selector follows (R44.1, D199, D201). */
function TypeChips({ onTypes }: { onTypes: (types: SearchType[]) => void }) {
  const [urlParams] = useSearchParams()
  const active = paramsFromUrl(urlParams).params.types
  return (
    <div className="type-chips" role="group" aria-label={strings.typesLegend}>
      {typeOptions.map(({ value, label }) => {
        const on = active.includes(value)
        return (
          <button
            key={value}
            className="btn chip"
            type="button"
            aria-pressed={on}
            onClick={() => onTypes(on ? active.filter((t) => t !== value) : [...active, value])}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

type Outcome = { key: string; response: SearchResponse } | { key: string; error: true }

/**
 * The two requests behind a results page (R44.4, D210). The main column asks for the selected
 * types other than kanji, or vocabulary when none is picked; the kanji column asks for the first
 * kanji of the same query when kanji is selected or nothing is, and never for tags (D126).
 */
function columnRequests(params: SearchParams) {
  const rest = params.types.filter((t) => t !== 'kanji')
  const kanjiOnly = params.types.length > 0 && rest.length === 0
  const wantsKanji = params.tags.length === 0 && (params.types.length === 0 || params.types.includes('kanji'))
  return {
    main: { ...params, types: kanjiOnly ? params.types : rest.length > 0 ? rest : params.tags.length > 0 ? [] : ['vocabulary' as SearchType] },
    kanji: wantsKanji && !kanjiOnly ? { ...params, types: ['kanji' as SearchType] } : null,
  }
}

/** What the main column holds, for its 'no more' line (R44.4). */
function mainLabel(types: SearchType[]) {
  const only = types.length === 1 ? typeOptions.find((o) => o.value === types[0]) : undefined
  return only ? only.label.toLowerCase() : strings.resultsLabel
}

/** Results of the search held in the URL (D173); the input itself lives in the layout. */
export function SearchPage() {
  const [urlParams] = useSearchParams()
  const navigate = useNavigate()
  const key = urlParams.toString()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [kanjiOutcome, setKanjiOutcome] = useState<{ key: string; response: SearchResponse } | null>(null)
  const [slowKey, setSlowKey] = useState('')
  const [breakdown, setBreakdown] = useState<Breakdown | null>(null)
  const { params: urlSearchParams } = paramsFromUrl(urlParams)
  const kanjiRequest = columnRequests(urlSearchParams).kanji
  // One page drives both columns, so the kanji request is keyed on the page too (R44.4, D210).
  const kanjiKey = kanjiRequest ? searchUrl(kanjiRequest, paramsFromUrl(urlParams).page) : ''

  useEffect(() => {
    const { params, page } = paramsFromUrl(new URLSearchParams(key))
    if (!params.q && params.tags.length === 0) return
    let live = true
    const timer = setTimeout(() => live && setSlowKey(key), LOADING_DELAY_MS)
    search(columnRequests(params).main, page)
      .then((response) => live && setOutcome({ key, response }))
      .catch(() => live && setOutcome({ key, error: true }))
      .finally(() => clearTimeout(timer))
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [key])

  useEffect(() => {
    if (!kanjiKey) return
    const { params: request, page } = paramsFromUrl(new URLSearchParams(kanjiKey.slice('/search?'.length)))
    let live = true
    search(request, page)
      .then((response) => live && setKanjiOutcome({ key: kanjiKey, response }))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [kanjiKey])

  // The parse starts once the search response reports Japanese input; a failed or slow parse just
  // leaves the row out, and never touches the results (D174).
  const japaneseQuery =
    outcome?.key === key && 'response' in outcome && outcome.response.input.inputType === 'japanese'
      ? paramsFromUrl(new URLSearchParams(key)).params.q
      : ''
  useEffect(() => {
    if (!japaneseQuery) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), PARSE_TIMEOUT_MS)
    parseText(japaneseQuery, controller.signal)
      .then((words) => setBreakdown({ key, words }))
      .catch(() => undefined)
      .finally(() => clearTimeout(timer))
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [japaneseQuery, key])
  const row = breakdown?.key === key && japaneseQuery && breakdown.words.length >= 2 ? breakdown.words : null

  // A result belongs to the URL that asked for it; any other is stale and shows as loading.
  const current = outcome?.key === key ? outcome : null

  function go(page: number, lang?: 'en') {
    const { params } = paramsFromUrl(urlParams)
    void navigate(searchUrl(lang ? { ...params, lang } : params, page))
  }

  function setTypes(types: SearchType[]) {
    const { params } = paramsFromUrl(urlParams)
    void navigate(searchUrl({ ...params, types }, 0))
  }

  return (
    <>
      {current && 'response' in current && <TypeChips onTypes={setTypes} />}
      {row && <BreakdownRow words={row} />}
      <div role="status">{!current && slowKey === key ? strings.searching : ''}</div>
      {current && 'error' in current && <p role="alert">{strings.error}</p>}
      {current && 'response' in current && (
        <Results
          response={current.response}
          kanji={kanjiRequest && kanjiOutcome?.key === kanjiKey ? kanjiOutcome.response : null}
          mainLabel={mainLabel(columnRequests(urlSearchParams).main.types)}
          kanjiOnly={urlSearchParams.types.length > 0 && urlSearchParams.types.every((t) => t === 'kanji')}
          onSearchAsEnglish={() => go(0, 'en')}
          onPage={(p) => go(p)}
        />
      )}
    </>
  )
}

function Results({
  response,
  kanji: kanjiResponse,
  mainLabel,
  kanjiOnly,
  onPage,
  onSearchAsEnglish,
}: {
  response: SearchResponse
  kanji: SearchResponse | null
  mainLabel: string
  kanjiOnly: boolean
  onPage: (page: number) => void
  onSearchAsEnglish: () => void
}) {
  const { pathname, search: urlSearch } = useLocation()
  const { content, page, input } = response
  const [furigana, setFurigana] = useState(true)
  const segments = useResultFurigana(content.flatMap((h) => (h.type === 'vocabulary' ? [h.result] : [])))
  const asEnglish = input.englishAlternative ? (
    <button className="btn-text" type="button" onClick={onSearchAsEnglish}>
      {strings.searchAsEnglish}
    </button>
  ) : null
  const kanjiHits = kanjiResponse?.content.filter((h) => h.type === 'kanji') ?? []
  if (content.length === 0 && page.totalElements === 0 && kanjiHits.length === 0) {
    const tried = input.deinflected[0]
    return (
      <section>
        <p>{strings.noResults}</p>
        {tried && input.normalized && <p>{strings.searchedAs(tried.form, tried.chain, input.normalized)}</p>}
        <p>{strings.noResultsHint}</p>
        {asEnglish}
      </section>
    )
  }
  const vocab = content.filter((h) => h.type === 'vocabulary')
  const names = content.filter((h) => h.type === 'names')
  const mainKanji = kanjiOnly ? content.filter((h) => h.type === 'kanji') : []
  const sideKanji = kanjiHits
  const pastEnd = page.number > 0
  const totalPages = Math.max(page.totalPages, kanjiResponse?.page.totalPages ?? 0)
  const kanjiList = (hits: typeof mainKanji) => (
    <ul>
      {hits.map((hit) => (
        <li key={hit.result.character}>
          <Link to={`/kanji/${encodeURIComponent(hit.result.character)}`} state={{ from: `${pathname}${urlSearch}` }} lang="ja" className="side-kanji">
            {hit.result.character}
          </Link>{' '}
          <span className="kanji-meanings">{hit.result.meanings.join(strings.glossSeparator)}</span>
        </li>
      ))}
    </ul>
  )
  return (
    <section className="results">
      {(sideKanji.length > 0 || (kanjiResponse && pastEnd)) && (
        <aside className="results-kanji" aria-labelledby="kanji-heading">
          <h2 id="kanji-heading">{strings.groupKanji}</h2>
          {sideKanji.length > 0 ? kanjiList(sideKanji) : <p className="no-more">{strings.noMore(strings.groupKanji.toLowerCase())}</p>}
        </aside>
      )}
      <div className="results-main">
        <div className="results-tools">
          {asEnglish}
          <FuriganaToggle shown={furigana} onToggle={() => setFurigana((v) => !v)} />
        </div>
        {mainKanji.length > 0 && (
          <div className="results-kanji-main">
            <h2>{strings.groupKanji}</h2>
            {kanjiList(mainKanji)}
          </div>
        )}
        {content.length === 0 && pastEnd && <p className="no-more">{strings.noMore(mainLabel)}</p>}
        {vocab.length > 0 && (
          <div>
            <h2>{strings.groupVocabulary}</h2>
            <ul className="entry-rows">
              {vocab.map((hit, i) => (
                <EntryRow type="vocabulary" key={hit.result.entSeq} entry={hit.result} segments={segments.get(hit.result.entSeq)} furigana={furigana} index={i} />
              ))}
            </ul>
          </div>
        )}
        {names.length > 0 && (
          <div>
            <h2>{strings.groupNames}</h2>
            <ul className="entry-rows">
              {names.map((hit) => (
                <EntryRow type="name" key={hit.result.entSeq} entry={hit.result} />
              ))}
            </ul>
          </div>
        )}
      </div>
      <nav className="results-pages">
        <button className="btn" type="button" disabled={page.number <= 0} onClick={() => onPage(page.number - 1)}>
          {strings.previousPage}
        </button>
        <span>{strings.pageOf(page.number + 1, totalPages)}</span>
        <button className="btn" type="button" disabled={page.number + 1 >= totalPages} onClick={() => onPage(page.number + 1)}>
          {strings.nextPage}
        </button>
      </nav>
    </section>
  )
}
