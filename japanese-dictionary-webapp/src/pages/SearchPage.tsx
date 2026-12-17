import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { type ParsedWord, type SearchResponse } from '../api'
import './Results.css'
import { FuriganaToggle } from './Furigana'
import { EntryRow, useResultFurigana } from './ResultRows'
import { paramsFromUrl, searchUrl, type SearchType } from '../searchQuery'
import { strings } from '../strings'
import { TypeChips } from './TypeChips'
import { columnPlan, useSearchColumns } from './useSearchColumns'
import { useBreakdown } from './useBreakdown'
import { RubyText, fitToSurface } from './Furigana'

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
function ResultTypeChips({ types, onTypes }: { types: SearchType[]; onTypes: (types: SearchType[]) => void }) {
  return (
    <div className="type-chips" role="group" aria-label={strings.typesLegend}>
      <TypeChips types={types} onTypes={onTypes} />
    </div>
  )
}

/** Results of the search held in the URL (D173); the input itself lives in the layout. */
export function SearchPage() {
  const [urlParams] = useSearchParams()
  const navigate = useNavigate()
  const { params, page } = paramsFromUrl(urlParams)
  const plan = columnPlan(params)
  const hasSearch = Boolean(params.q) || params.tags.length > 0
  const { current, slow, kanji, kanjiSettled } = useSearchColumns(plan, page, hasSearch)

  // The parse starts once the search response reports Japanese input; a failed or slow parse just
  // leaves the row out, and never touches the results (D174).
  const japanese = current && 'response' in current && current.response.input.inputType === 'japanese'
  const row = useBreakdown(japanese ? params.q : '')

  function go(toPage: number, lang?: 'en') {
    void navigate(searchUrl(lang ? { ...params, lang } : params, toPage))
  }

  function setTypes(types: SearchType[]) {
    void navigate(searchUrl({ ...params, types }, 0))
  }

  return (
    <>
      {current && 'response' in current && <ResultTypeChips types={params.types} onTypes={setTypes} />}
      {row && <BreakdownRow words={row} />}
      <div role="status">{slow ? strings.searching : ''}</div>
      {current && 'error' in current && <p role="alert">{strings.error}</p>}
      {current && 'response' in current && (
        <Results
          response={current.response}
          kanji={kanji}
          kanjiSettled={kanjiSettled}
          mainLabel={plan.mainLabel}
          kanjiOnly={plan.kanjiOnly}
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
  kanjiSettled,
  onPage,
  onSearchAsEnglish,
}: {
  response: SearchResponse
  kanji: SearchResponse | null
  mainLabel: string
  kanjiOnly: boolean
  kanjiSettled: boolean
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
    // The kanji column loads on its own; the empty state waits until it has settled too (R44.4).
    if (!kanjiSettled) return null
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
