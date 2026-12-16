import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { search, type SearchResponse } from '../api'
import './Results.css'
import { FuriganaToggle } from './Furigana'
import { NameRow, VocabRow } from './ResultRows'
import { paramsFromUrl, searchUrl } from '../searchQuery'
import { strings } from '../strings'

const LOADING_DELAY_MS = 1000

type Outcome = { key: string; response: SearchResponse } | { key: string; error: true }

/** Results of the search held in the URL (D173); the input itself lives in the layout. */
export function SearchPage() {
  const [urlParams] = useSearchParams()
  const navigate = useNavigate()
  const key = urlParams.toString()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [slowKey, setSlowKey] = useState('')

  useEffect(() => {
    const { params, page } = paramsFromUrl(new URLSearchParams(key))
    if (!params.q && params.tags.length === 0) return
    let live = true
    const timer = setTimeout(() => live && setSlowKey(key), LOADING_DELAY_MS)
    search(params, page)
      .then((response) => live && setOutcome({ key, response }))
      .catch(() => live && setOutcome({ key, error: true }))
      .finally(() => clearTimeout(timer))
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [key])

  // A result belongs to the URL that asked for it; any other is stale and shows as loading.
  const current = outcome?.key === key ? outcome : null

  function go(page: number, lang?: 'en') {
    const { params } = paramsFromUrl(urlParams)
    void navigate(searchUrl(lang ? { ...params, lang } : params, page))
  }

  return (
    <>
      <div role="status">{!current && slowKey === key ? strings.searching : ''}</div>
      {current && 'error' in current && <p role="alert">{strings.error}</p>}
      {current && 'response' in current && (
        <Results response={current.response} onSearchAsEnglish={() => go(0, 'en')} onPage={(p) => go(p)} />
      )}
    </>
  )
}

function Results({
  response,
  onPage,
  onSearchAsEnglish,
}: {
  response: SearchResponse
  onPage: (page: number) => void
  onSearchAsEnglish: () => void
}) {
  const { pathname, search: urlSearch } = useLocation()
  const { content, page, input } = response
  const [furigana, setFurigana] = useState(true)
  const asEnglish = input.englishAlternative ? (
    <button type="button" onClick={onSearchAsEnglish}>
      {strings.searchAsEnglish}
    </button>
  ) : null
  if (content.length === 0) {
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
  const kanji = content.filter((h) => h.type === 'kanji')
  return (
    <section className="results">
      <div className="results-main">
        {asEnglish}
        <FuriganaToggle shown={furigana} onToggle={() => setFurigana((v) => !v)} />
        {vocab.length > 0 && (
          <div>
            <h2>{strings.groupVocabulary}</h2>
            <ul className="entry-rows">
              {vocab.map((hit, i) => (
                <VocabRow key={hit.result.entSeq} entry={hit.result} furigana={furigana} index={i} />
              ))}
            </ul>
          </div>
        )}
        {names.length > 0 && (
          <div>
            <h2>{strings.groupNames}</h2>
            <ul className="entry-rows">
              {names.map((hit) => (
                <NameRow key={hit.result.entSeq} entry={hit.result} />
              ))}
            </ul>
          </div>
        )}
      </div>
      {kanji.length > 0 && (
        <aside className="results-kanji" aria-labelledby="kanji-heading">
          <h2 id="kanji-heading">{strings.groupKanji}</h2>
          <ul>
            {kanji.map((hit) => (
              <li key={hit.result.character}>
                <Link to={`/kanji/${encodeURIComponent(hit.result.character)}`} state={{ from: `${pathname}${urlSearch}` }} lang="ja" className="side-kanji">
                  {hit.result.character}
                </Link>{' '}
                <span>{hit.result.meanings.join(strings.glossSeparator)}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}
      <nav className="results-pages">
        <button type="button" disabled={page.number <= 0} onClick={() => onPage(page.number - 1)}>
          {strings.previousPage}
        </button>
        <span>{strings.pageOf(page.number + 1, page.totalPages)}</span>
        <button type="button" disabled={page.number + 1 >= page.totalPages} onClick={() => onPage(page.number + 1)}>
          {strings.nextPage}
        </button>
      </nav>
    </section>
  )
}
