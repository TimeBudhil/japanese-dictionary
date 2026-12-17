import { useState, type MouseEvent } from 'react'
import { strings } from './strings'
import { MoonIcon, PaletteIcon } from './ToolIcons'
import { PALETTE_IDS, paletteFrom, type PaletteId } from './palettes'

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage blocked: the choice lasts until reload.
  }
}

// The saved choice is already applied to <html> by the script in index.html (D179).
export function ThemeToggle({ paletteOpen, onPalette }: { paletteOpen: boolean; onPalette: (e: MouseEvent<HTMLButtonElement>) => void }) {
  const root = document.documentElement
  const [theme, setTheme] = useState(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light')

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    root.setAttribute('data-theme', next)
    save('theme', next)
    setTheme(next)
  }

  return (
    <div role="group" aria-label={strings.themeGroup}>
      <button className="btn-icon" type="button" aria-label={strings.themeToggle} aria-pressed={theme === 'dark'} onClick={toggleTheme}>
        <MoonIcon />
      </button>
      <button className="btn-icon" type="button" aria-label={strings.paletteToggle} aria-expanded={paletteOpen} onClick={onPalette}>
        <PaletteIcon />
      </button>
    </div>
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
