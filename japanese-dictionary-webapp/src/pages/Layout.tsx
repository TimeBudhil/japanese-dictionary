import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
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

type Tool = 'drawing' | 'radicals' | 'options' | 'menu' | 'palette'
type PaletteHost = 'bar' | 'menu'

/** One layout route holds the single search input for every page, never remounted (D173, R37.2). */
export function Layout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [urlParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [types, setTypes] = useState<SearchType[]>([])
  const [lang, setLang] = useState<Lang>('auto')
  const [open, setOpen] = useState<Tool | null>(null)
  // The Palette button sits in the nav (wide bar) and in the menu panel (narrow); its menu opens under whichever was pressed.
  const [paletteHost, setPaletteHost] = useState<PaletteHost>('bar')
  const paletteButton = useRef<HTMLElement | null>(null)
  const icons = useRef<Record<Exclude<Tool, 'palette'>, HTMLButtonElement | null>>({ drawing: null, radicals: null, options: null, menu: null })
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
  const nav = useRef<HTMLElement>(null)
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

  // Focus goes back to the icon that opened the tool; a palette opened from the menu panel returns to the menu icon.
  const focusTool = useCallback(
    (tool: Tool) => {
      if (tool === 'palette') (paletteHost === 'menu' ? icons.current.menu : paletteButton.current)?.focus()
      else icons.current[tool]?.focus()
    },
    [paletteHost],
  )

  // One popover is open at a time. A pointerdown outside the search form closes it; one inside the
  // form (the input, the icons, the popover itself) does not (D190). The menu counts its own icon and
  // panel as inside, and an outside click returns focus to its icon (D198). Esc closes it and returns focus.
  useEffect(() => {
    if (!open) return
    const tool = open
    function onPointerDown(e: PointerEvent) {
      const inside = tool === 'menu' ? menu.current : tool === 'palette' ? (paletteHost === 'menu' ? menu.current : nav.current) : form.current
      if (inside?.contains(e.target as Node)) return
      setOpen(null)
      // The click's default action then drops focus on the body; put it back on the icon unless it moved on purpose.
      if (tool === 'menu' || tool === 'palette')
        setTimeout(() => {
          if (document.activeElement === document.body) focusTool(tool)
        }, 0)
    }
    function onEscape(e: globalThis.KeyboardEvent) {
      if (e.key !== 'Escape') return
      setOpen(null)
      focusTool(tool)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onEscape)
    }
  }, [open, paletteHost, focusTool])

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

  function closeTool() {
    const tool = open
    setOpen(null)
    if (tool) focusTool(tool)
  }

  function onPalette(host: PaletteHost) {
    return (e: MouseEvent<HTMLButtonElement>) => {
      paletteButton.current = e.currentTarget
      setPaletteHost(host)
      setOpen((o) => (o === 'palette' && paletteHost === host ? null : 'palette'))
    }
  }

  function toolIcon(tool: Exclude<Tool, 'palette'>, label: string, icon: ReactNode) {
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

  const links = (host: PaletteHost) => (
    <>
      <NavLink className="btn-text" to="/history">{strings.navHistory}</NavLink>
      <NavLink className="btn-text" to="/lists">{strings.navLists}</NavLink>
      <NavLink className="btn-text" to="/about">{strings.navAbout}</NavLink>
      <div role="group" aria-label={strings.themeGroup}>
        <ThemeToggle />
        <PaletteButton open={open === 'palette' && paletteHost === host} onClick={onPalette(host)} />
      </div>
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
              <SearchFilters types={types} onTypes={(t) => applyFilters({ types: t })} lang={lang} onLang={(l) => applyFilters({ lang: l })} />
            </ToolPopover>
          )}
        </form>
        {!home && (
          <>
            <nav ref={nav} aria-label={strings.navLabel}>
              {links('bar')}
              {open === 'palette' && paletteHost === 'bar' && (
                <ToolPopover label={strings.paletteMenu} className="palette-popover">
                  <PaletteMenu onPicked={closeTool} />
                </ToolPopover>
              )}
            </nav>
            <div ref={menu} className="menu">
              {toolIcon('menu', strings.menuButton, <MenuIcon />)}
              {open === 'menu' && (
                <ToolPopover label={strings.menuButton} className="menu-panel">
                  <div className="menu-links" onClick={(e) => (e.target as HTMLElement).closest('a') && closeTool()}>{links('menu')}</div>
                </ToolPopover>
              )}
              {open === 'palette' && paletteHost === 'menu' && (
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
