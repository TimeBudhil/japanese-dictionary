import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { paramsFromUrl, parseSearchInput, searchUrl, type Lang, type SearchType } from '../searchQuery'
import { recordSearch } from '../searchHistory'
import { strings } from '../strings'
import { PaletteButton, PaletteMenu } from '../Palette'
import { ThemeToggle } from '../ThemeToggle'
import { DrawIcon, MenuIcon, OptionsIcon, RadicalsIcon } from '../ToolIcons'
import './Layout.css'
import { DrawingPad } from './DrawingPad'
import { RadicalPicker } from './RadicalPicker'
import { glide } from './glide'
import { SearchFilters } from './SearchFilters'
import { ToolPopover } from './ToolPopover'
import { useToolPopover, type IconTool, type PaletteHost } from './useToolPopover'

/** One layout route holds the single search input for every page, never remounted (D173, R37.2). */
export function Layout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [urlParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [types, setTypes] = useState<SearchType[]>([])
  const [lang, setLang] = useState<Lang>('auto')
  const { open, isPaletteOpenIn, close: closeTool, toggle, togglePalette, iconRef, form, menu, nav } = useToolPopover()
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

  // On a results page a type or language change reruns the search at once from page 1, as the chips do
  // (R38.4, D199, D212); the popover stays open. Elsewhere it only sets the state the next search uses.
  function applyFilters(next: { types?: SearchType[]; lang?: Lang }) {
    if (!onResults) {
      if (next.types) setTypes(next.types)
      if (next.lang) setLang(next.lang)
      return
    }
    const { params } = paramsFromUrl(urlParams)
    void navigate(searchUrl({ ...params, ...next }))
  }

  function toolIcon(tool: IconTool, label: string, icon: ReactNode) {
    return (
      <button
        className="btn-icon"
        ref={iconRef(tool)}
        type="button"
        aria-label={label}
        aria-expanded={open === tool}
        onClick={() => toggle(tool)}
      >
        {icon}
      </button>
    )
  }

  const links = (host: PaletteHost) => {
    // In the menu panel a followed link closes it; in the bar there is nothing open to close.
    const onLink = host === 'menu' ? closeTool : undefined
    return (
      <>
        <NavLink className="btn-text" to="/history" onClick={onLink}>{strings.navHistory}</NavLink>
        <NavLink className="btn-text" to="/lists" onClick={onLink}>{strings.navLists}</NavLink>
        <NavLink className="btn-text" to="/about" onClick={onLink}>{strings.navAbout}</NavLink>
        <div role="group" aria-label={strings.themeGroup}>
          <ThemeToggle />
          <PaletteButton open={isPaletteOpenIn(host)} onClick={togglePalette(host)} />
        </div>
      </>
    )
  }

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
          {toolIcon('drawing', strings.drawButton, <DrawIcon />)}
          {toolIcon('radicals', strings.radicalPickerButton, <RadicalsIcon />)}
          {toolIcon('options', strings.searchOptions, <OptionsIcon />)}
          <button className="btn" type="submit">{strings.searchButton}</button>
          {open === 'drawing' && (
            <ToolPopover label={strings.drawTitle}>
              <DrawingPad onPick={(kanji) => setQuery((q) => q + kanji)} onClose={closeTool} />
            </ToolPopover>
          )}
          {open === 'radicals' && (
            <ToolPopover label={strings.radicalPickerHeading}>
              <RadicalPicker onPick={(c) => setQuery((q) => q + c)} />
            </ToolPopover>
          )}
          {open === 'options' && (
            <ToolPopover label={strings.optionsTitle}>
              <SearchFilters types={types} onTypes={(t) => applyFilters({ types: t })} lang={lang} onLang={(l) => applyFilters({ lang: l })} />
            </ToolPopover>
          )}
        </form>
        {!home && (
          <>
            <nav ref={nav} aria-label={strings.navLabel}>
              {links('bar')}
              {isPaletteOpenIn('bar') && (
                <ToolPopover label={strings.paletteMenu} className="palette-popover">
                  <PaletteMenu onPicked={closeTool} />
                </ToolPopover>
              )}
            </nav>
            <div ref={menu} className="menu">
              {toolIcon('menu', strings.menuButton, <MenuIcon />)}
              {open === 'menu' && (
                <ToolPopover label={strings.menuButton} className="menu-panel">
                  <div className="menu-links">{links('menu')}</div>
                </ToolPopover>
              )}
              {isPaletteOpenIn('menu') && (
                <ToolPopover label={strings.paletteMenu} className="palette-popover menu-panel">
                  <PaletteMenu onPicked={closeTool} />
                </ToolPopover>
              )}
            </div>
          </>
        )}
      </header>
      <main>
        <h1 className="sr-only">{strings.appTitle}</h1>
        <Outlet />
        {home && (
          <p className="home-about">
            <Link className="btn-text" to="/about">{strings.navAbout}</Link>
          </p>
        )}
      </main>
    </>
  )
}
