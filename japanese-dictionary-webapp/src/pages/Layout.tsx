import { useRef, useState, type FormEvent } from 'react'
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { paramsFromUrl, parseSearchInput, searchUrl, type Lang, type SearchType } from '../searchQuery'
import { recordSearch } from '../searchHistory'
import { strings } from '../strings'
import { ThemeToggle } from '../ThemeToggle'
import { DrawingPad } from './DrawingPad'
import { RadicalPicker } from './RadicalPicker'
import { SearchFilters } from './SearchFilters'

/** One layout route holds the single search input for every page, never remounted (D173, R37.2). */
export function Layout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [urlParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [types, setTypes] = useState<SearchType[]>([])
  const [lang, setLang] = useState<Lang>('auto')
  const [padOpen, setPadOpen] = useState(false)
  const padButton = useRef<HTMLButtonElement>(null)
  const key = urlParams.toString()
  const onResults = pathname === '/search'

  // Back, forward and reloads of a results URL put the search back in the input. State is adjusted
  // while rendering, keyed on the URL, so the input node and its text are not reset by an effect.
  const urlKey = onResults ? key : null
  const [syncedKey, setSyncedKey] = useState<string | null>(null)
  if (urlKey !== null && urlKey !== syncedKey) {
    const { params } = paramsFromUrl(new URLSearchParams(urlKey))
    setSyncedKey(urlKey)
    setQuery([params.q, ...params.tags.map((t) => `#${t}`)].filter(Boolean).join(' '))
    setTypes(params.types)
    setLang(params.lang)
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const params = parseSearchInput(query, types, lang)
    if (!params.q && params.tags.length === 0) return
    recordSearch(query)
    void navigate(searchUrl(params))
  }

  return (
    <main>
      <h1>{strings.appTitle}</h1>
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
      <Outlet />
      <ThemeToggle />
    </main>
  )
}
