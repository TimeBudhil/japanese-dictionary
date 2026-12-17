import { useState } from 'react'
import { strings } from './strings'
import { MoonIcon } from './ToolIcons'

export function save(key: string, value: string) {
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

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    root.setAttribute('data-theme', next)
    save('theme', next)
    setTheme(next)
  }

  return (
    <button className="btn-icon" type="button" aria-label={strings.themeToggle} aria-pressed={theme === 'dark'} onClick={toggleTheme}>
      <MoonIcon />
    </button>
  )
}
