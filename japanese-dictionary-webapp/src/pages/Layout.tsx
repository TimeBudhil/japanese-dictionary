import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { paramsFromUrl, parseSearchInput, searchUrl, type Lang, type SearchType } from '../searchQuery'
import { recordSearch } from '../searchHistory'
import { strings } from '../strings'
import { ThemeToggle } from '../ThemeToggle'
import './Layout.css'
import { DrawingPad } from './DrawingPad'
import { RadicalPicker } from './RadicalPicker'
import { glide } from './glide'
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

  const home = pathname === '/'
  const form = useRef<HTMLFormElement>(null)
  const lastRect = useRef<DOMRect | null>(null)
  const lastHome = useRef(home)
  const composing = useRef(false)

  // FLIP: the input's box in the old place is measured after each commit; when the page changes
  // between home and the bar, the same node plays from there to its new place (R37.2, D164).
  useLayoutEffect(() => {
    const el = form.current
    if (!el) return
    if (lastHome.current !== home && lastRect.current) glide(el, lastRect.current)
    lastHome.current = home
    lastRect.current = el.getBoundingClientRect()
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (composing.current) return // Enter that confirms an IME composition never searches (R37.8)
    const params = parseSearchInput(query, types, lang)
    if (!params.q && params.tags.length === 0) return
    recordSearch(query)
    void navigate(searchUrl(params))
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
  }

  return (
    <>
      <header className={home ? 'top home' : 'top bar'}>
        <Link to="/" className="seal" aria-label={strings.homeLink}>
          <span lang="ja">{strings.sealGlyph}</span>
        </Link>
        <form ref={form} onSubmit={onSubmit} role="search">
          <label htmlFor="q">{strings.searchLabel}</label>
          <input
            id="q"
            type="search"
            placeholder={strings.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            onCompositionStart={() => {
              composing.current = true
            }}
            onCompositionEnd={() => {
              // Safari sends the confirming Enter after compositionend, so the flag drops a tick later.
              setTimeout(() => {
                composing.current = false
              }, 0)
            }}
          />
          <button className="btn" type="submit">{strings.searchButton}</button>
          <details className="options">
            <summary>{strings.searchOptions}</summary>
            <button className="btn-icon" ref={padButton} type="button" aria-expanded={padOpen} onClick={() => setPadOpen((o) => !o)}>
              {strings.drawButton}
            </button>
            <SearchFilters types={types} onTypes={setTypes} lang={lang} onLang={setLang} />
            <RadicalPicker onPick={(c) => setQuery((q) => q + c)} />
          </details>
        </form>
        {!home && (
          <nav aria-label={strings.navLabel}>
            <NavLink to="/history">{strings.navHistory}</NavLink>
            <NavLink to="/lists">{strings.navLists}</NavLink>
            <NavLink to="/about">{strings.navAbout}</NavLink>
            <ThemeToggle />
          </nav>
        )}
      </header>
      {padOpen && (
        <DrawingPad
          onPick={(kanji) => setQuery((q) => q + kanji)}
          onClose={() => {
            setPadOpen(false)
            padButton.current?.focus()
          }}
        />
      )}
      <main>
        <h1 className="sr-only">{strings.appTitle}</h1>
        <Outlet />
        {home && (
          <p className="home-about">
            <Link to="/about">{strings.navAbout}</Link>
          </p>
        )}
      </main>
    </>
  )
}
