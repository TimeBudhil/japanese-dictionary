import { useState, type MouseEvent } from 'react'
import { strings } from './strings'
import { PaletteIcon } from './ToolIcons'
import { PALETTE_IDS, paletteFrom, type PaletteId } from './palettes'
import { save } from './ThemeToggle'

/** The button that opens the palette menu; the caller owns the open state. */
export function PaletteButton({ open, onClick }: { open: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button className="btn-icon" type="button" aria-label={strings.paletteToggle} aria-expanded={open} onClick={onClick}>
      <PaletteIcon />
    </button>
  )
}

/** The palette menu's content: six swatch buttons, two dots and the name, the current one pressed (D205).
    Each swatch carries its own data-palette so its dots take that combination's accent and tag. */
export function PaletteMenu({ onPicked }: { onPicked: () => void }) {
  const [current, setCurrent] = useState<PaletteId>(paletteFrom(document.documentElement.getAttribute('data-palette')))
  function pick(id: PaletteId) {
    document.documentElement.setAttribute('data-palette', id)
    save('palette', id)
    setCurrent(id)
    onPicked()
  }
  return (
    <div className="swatches">
      {PALETTE_IDS.map((id) => (
        <button key={id} className="btn swatch" type="button" data-palette={id} aria-pressed={current === id} onClick={() => pick(id)}>
          <span className="swatch-dot swatch-accent" aria-hidden="true" />
          <span className="swatch-dot swatch-tag" aria-hidden="true" />
          {strings.paletteNames[id]}
        </button>
      ))}
    </div>
  )
}
