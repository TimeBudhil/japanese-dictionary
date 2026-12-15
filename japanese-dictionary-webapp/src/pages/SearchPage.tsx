import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { search, type SearchHit, type SearchResponse } from '../api'
import { parseSearchInput, type Lang, type SearchParams, type SearchType } from '../searchQuery'
import { strings } from '../strings'
import { DrawingPad } from './DrawingPad'
import { SearchFilters } from './SearchFilters'
import { RadicalPicker } from './RadicalPicker'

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

type State =
  | { kind: 'idle' }
  | { kind: 'loading'; slow: boolean }
  | { kind: 'error' }
  | { kind: 'done'; response: SearchResponse }

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const latest = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [padOpen, setPadOpen] = useState(false)
  const padButton = useRef<HTMLButtonElement>(null)
  const [types, setTypes] = useState<SearchType[]>([])
  const [lang, setLang] = useState<Lang>('auto')
  const submitted = useRef<SearchParams>({ q: '', types: [], tags: [], lang: 'auto' })

  useEffect(() => () => clearTimeout(timer.current), [])

  async function run(params: SearchParams, page: number) {
    const id = ++latest.current
    clearTimeout(timer.current)
    setState({ kind: 'loading', slow: false })
    timer.current = setTimeout(() => {
      if (id === latest.current) setState({ kind: 'loading', slow: true })
    }, LOADING_DELAY_MS)
    try {
      const response = await search(params, page)
      if (id === latest.current) setState({ kind: 'done', response })
    } catch {
      if (id === latest.current) setState({ kind: 'error' })
    } finally {
      if (id === latest.current) clearTimeout(timer.current)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const params = parseSearchInput(query, types, lang)
    if (!params.q && params.tags.length === 0) return
    submitted.current = params
    void run(params, 0)
  }

  function searchAsEnglish() {
    setLang('en')
    submitted.current = { ...submitted.current, lang: 'en' }
    void run(submitted.current, 0)
  }

  return (
    <>
      <form onSubmit={onSubmit} role="search">
        <label htmlFor="q">{strings.searchLabel}</label>
        <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="submit">{strings.searchButton}</button>
        <button ref={padButton} type="button" aria-expanded={padOpen} onClick={() => setPadOpen((o) => !o)}>
          {strings.drawButton}
        </button>
        <SearchFilters types={types} onTypes={setTypes} lang={lang} onLang={setLang} />
        <RadicalPicker onPick={(c) => setQuery((q) => q + c)} />
      </form>
      {padOpen && (
        <DrawingPad
          onPick={(kanji) => setQuery((q) => q + kanji)}
          onClose={() => {
            setPadOpen(false)
            padButton.current?.focus()
          }}
        />
      )}
      <div role="status">{state.kind === 'loading' && state.slow ? strings.searching : ''}</div>
      {state.kind === 'error' && <p role="alert">{strings.error}</p>}
      {state.kind === 'done' && <Results response={state.response} onSearchAsEnglish={searchAsEnglish} onPage={(p) => void run(submitted.current, p)} />}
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
                    <Link to={to} lang="ja">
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
