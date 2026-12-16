import { useState } from 'react'
import { strings } from './strings'

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage blocked: the choice lasts until reload.
  }
}

// The saved choice is already applied to <html> by the script in index.html (D179).
export function ThemeToggle() {
  const root = document.documentElement
  const [theme, setTheme] = useState(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light')
  const [palette, setPalette] = useState(root.getAttribute('data-palette') === 'burgundy' ? 'burgundy' : 'crimson')

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    root.setAttribute('data-theme', next)
    save('theme', next)
    setTheme(next)
  }

  function togglePalette() {
    const next = palette === 'burgundy' ? 'crimson' : 'burgundy'
    root.setAttribute('data-palette', next)
    save('palette', next)
    setPalette(next)
  }

  return (
    <div role="group" aria-label={strings.themeGroup}>
      <button className="btn-text" type="button" aria-pressed={theme === 'dark'} onClick={toggleTheme}>
        {strings.themeToggle}
      </button>
      <button className="btn-text" type="button" aria-pressed={palette === 'burgundy'} onClick={togglePalette}>
        {strings.paletteToggle}
      </button>
    </div>
  )
}
