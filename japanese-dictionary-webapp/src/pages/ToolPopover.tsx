import { useEffect, useRef, type ReactNode } from 'react'
import './ToolPopover.css'

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), canvas[tabindex], [href], [tabindex]:not([tabindex="-1"])'

/** A tool's popover: overlays the page under the search input, never moves it (D180, R38.1). The
    layout owns which one is open; focus moves into it when it opens. */
export function ToolPopover({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    // A tool that focuses its own control (the drawing pad's canvas) has already moved focus inside.
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>(FOCUSABLE) ?? el).focus()
  }, [])
  return (
    <div ref={root} className={className ? `tool-popover ${className}` : 'tool-popover'} role="dialog" aria-label={label} tabIndex={-1}>
      {children}
    </div>
  )
}
