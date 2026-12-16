import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { search, type SearchHit, type SearchResponse } from '../api'
import { paramsFromUrl, searchUrl } from '../searchQuery'
import { strings } from '../strings'

const LOADING_DELAY_MS = 1000

const groups: { type: SearchHit['type']; heading: string }[] = [
  { type: 'vocabulary', heading: strings.groupVocabulary },
  { type: 'kanji', heading: strings.groupKanji },
  { type: 'names', heading: strings.groupNames },
]

function hitText(hit: SearchHit): { headword: string; reading: string; gloss: string; to: string } {
  switch (hit.type) {
    case 'vocabulary': {
      const r = hit.result
      return { headword: r.kanji[0] ?? r.readings[0], reading: r.kanji.length ? r.readings[0] : '', gloss: r.senses[0]?.glosses.join(strings.glossSeparator) ?? '', to: `/word/${r.entSeq}` }
    }
    case 'kanji':
      return { headword: hit.result.character, reading: '', gloss: hit.result.meanings.join(strings.glossSeparator), to: `/kanji/${encodeURIComponent(hit.result.character)}` }
    case 'names': {
      const r = hit.result
      return { headword: r.kanji[0] ?? r.readings[0], reading: r.kanji.length ? r.readings[0] : '', gloss: '', to: `/name/${r.entSeq}` }
    }
  }
}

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
  return (
    <section>
      {asEnglish}
      {groups.map(({ type, heading }) => {
        const hits = content.filter((h) => h.type === type)
        if (hits.length === 0) return null
        return (
          <div key={type}>
            <h2>{heading}</h2>
            <ul>
              {hits.map((hit) => {
                const { headword, reading, gloss, to } = hitText(hit)
                const key = hit.type === 'kanji' ? hit.result.character : hit.result.entSeq
                return (
                  <li key={key}>
                    <Link to={to} state={{ from: `${pathname}${urlSearch}` }} lang="ja">
                      {headword}
                    </Link>{' '}
                    {reading && <span lang="ja">{reading}</span>}
                    {reading && gloss && strings.readingSeparator}
                    {gloss && <span>{gloss}</span>}
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      <nav>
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
