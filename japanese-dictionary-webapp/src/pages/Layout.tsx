import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { paramsFromUrl, parseSearchInput, searchUrl, type Lang, type SearchType } from '../searchQuery'
import { recordSearch } from '../searchHistory'
import { strings } from '../strings'
import { ThemeToggle } from '../ThemeToggle'
import { DrawIcon, MenuIcon, OptionsIcon, RadicalsIcon } from '../ToolIcons'
import './Layout.css'
import { DrawingPad } from './DrawingPad'
import { RadicalPicker } from './RadicalPicker'
import { glide } from './glide'
import { SearchFilters } from './SearchFilters'
import { ToolPopover } from './ToolPopover'

type Tool = 'drawing' | 'radicals' | 'options' | 'menu'

/** One layout route holds the single search input for every page, never remounted (D173, R37.2). */
export function Layout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [urlParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [types, setTypes] = useState<SearchType[]>([])
  const [lang, setLang] = useState<Lang>('auto')
  const [open, setOpen] = useState<Tool | null>(null)
  const icons = useRef<Record<Tool, HTMLButtonElement | null>>({ drawing: null, radicals: null, options: null, menu: null })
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
  const menu = useRef<HTMLDivElement>(null)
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

  // One popover is open at a time. A pointerdown outside the search form closes it; one inside the
  // form (the input, the icons, the popover itself) does not (D190). The menu counts its own icon and
  // panel as inside, and an outside click returns focus to its icon (D198). Esc closes it and returns focus.
  useEffect(() => {
    if (!open) return
    const tool = open
    function onPointerDown(e: PointerEvent) {
      const inside = tool === 'menu' ? menu.current : form.current
      if (inside?.contains(e.target as Node)) return
      setOpen(null)
      // The click's default action then drops focus on the body; put it back on the icon unless it moved on purpose.
      if (tool === 'menu')
        setTimeout(() => {
          if (document.activeElement === document.body) icons.current.menu?.focus()
        }, 0)
    }
    function onEscape(e: globalThis.KeyboardEvent) {
      if (e.key !== 'Escape') return
      setOpen(null)
      icons.current[tool]?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onEscape)
    }
  }, [open])

  function closeTool() {
    const tool = open
    setOpen(null)
    if (tool) icons.current[tool]?.focus()
  }

  function toolIcon(tool: Tool, label: string, icon: ReactNode) {
    return (
      <button
        className="btn-icon"
        ref={(el) => {
          icons.current[tool] = el
        }}
        type="button"
        aria-label={label}
        aria-expanded={open === tool}
        onClick={() => setOpen((o) => (o === tool ? null : tool))}
      >
        {icon}
      </button>
    )
  }

  const links = (
    <>
      <NavLink className="btn-text" to="/history">{strings.navHistory}</NavLink>
      <NavLink className="btn-text" to="/lists">{strings.navLists}</NavLink>
      <NavLink className="btn-text" to="/about">{strings.navAbout}</NavLink>
      <ThemeToggle />
    </>
  )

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
              <SearchFilters types={types} onTypes={setTypes} lang={lang} onLang={setLang} />
            </ToolPopover>
          )}
        </form>
        {!home && (
          <>
            <nav aria-label={strings.navLabel}>{links}</nav>
            <div ref={menu} className="menu">
              {toolIcon('menu', strings.menuButton, <MenuIcon />)}
              {open === 'menu' && (
                <ToolPopover label={strings.menuButton} className="menu-panel">
                  <div className="menu-links" onClick={(e) => (e.target as HTMLElement).closest('a') && closeTool()}>{links}</div>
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
            <Link to="/about">{strings.navAbout}</Link>
          </p>
        )}
      </main>
    </>
  )
}
