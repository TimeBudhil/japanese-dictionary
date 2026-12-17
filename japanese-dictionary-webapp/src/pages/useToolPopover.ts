import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'

export type Tool = 'drawing' | 'radicals' | 'options' | 'menu' | 'palette'
export type PaletteHost = 'bar' | 'menu'
export type IconTool = Exclude<Tool, 'palette'>

/**
 * One popover is open at a time (D196). A pointerdown outside its region closes it; the region is the
 * search form for the tools, the menu icon and panel for the menu, and the nav or the menu for the palette,
 * whichever hosts it (D190, D198). Esc closes it and returns focus to the opener (D197). The palette host
 * (the bar at 960 px and wider, the menu panel below) is decided here and nowhere else.
 */
export function useToolPopover() {
  const [open, setOpen] = useState<Tool | null>(null)
  const [paletteHost, setPaletteHost] = useState<PaletteHost>('bar')
  const paletteButton = useRef<HTMLElement | null>(null)
  const icons = useRef<Record<IconTool, HTMLButtonElement | null>>({ drawing: null, radicals: null, options: null, menu: null })
  const form = useRef<HTMLFormElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const nav = useRef<HTMLElement>(null)

  // The region a pointerdown must land in to leave the popover open, and the opener that gets focus back.
  const regionFor = useCallback(
    (tool: Tool) => (tool === 'menu' ? menu.current : tool === 'palette' ? (paletteHost === 'menu' ? menu.current : nav.current) : form.current),
    [paletteHost],
  )
  const focusTool = useCallback(
    (tool: Tool) => {
      if (tool === 'palette') (paletteHost === 'menu' ? icons.current.menu : paletteButton.current)?.focus()
      else icons.current[tool]?.focus()
    },
    [paletteHost],
  )

  useEffect(() => {
    if (!open) return
    const tool = open
    function onPointerDown(e: PointerEvent) {
      if (regionFor(tool)?.contains(e.target as Node)) return
      setOpen(null)
      // The click's default action then drops focus on the body; put it back on the icon unless it moved on purpose.
      if (tool === 'menu' || tool === 'palette')
        setTimeout(() => {
          if (document.activeElement === document.body) focusTool(tool)
        }, 0)
    }
    function onEscape(e: KeyboardEvent) {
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
  }, [open, regionFor, focusTool])

  /** Close the open popover and return focus to its opener. */
  const close = useCallback(() => {
    setOpen(null)
    if (open) focusTool(open)
  }, [open, focusTool])

  const toggle = (tool: IconTool) => setOpen((o) => (o === tool ? null : tool))

  /** Click handler for a Palette button in `host`; its menu opens under that button. */
  function togglePalette(host: PaletteHost) {
    return (e: MouseEvent<HTMLButtonElement>) => {
      paletteButton.current = e.currentTarget
      setPaletteHost(host)
      setOpen((o) => (o === 'palette' && paletteHost === host ? null : 'palette'))
    }
  }

  return {
    open,
    isPaletteOpenIn: (host: PaletteHost) => open === 'palette' && paletteHost === host,
    close,
    toggle,
    togglePalette,
    iconRef: (tool: IconTool) => (el: HTMLButtonElement | null) => {
      icons.current[tool] = el
    },
    form,
    menu,
    nav,
  }
}
