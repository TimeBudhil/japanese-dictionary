/** Search history on the device: the newest 50 searches, a repeat moves to the top (D175, R22.1). */
const KEY = 'searchHistory'
const OFF_KEY = 'searchHistoryOff'
export const HISTORY_LIMIT = 50

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function write(items: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    // storage unavailable: history is simply not kept
  }
}

export function historyEnabled(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) !== '1'
  } catch {
    return true
  }
}

export function setHistoryEnabled(on: boolean) {
  try {
    if (on) localStorage.removeItem(OFF_KEY)
    else {
      localStorage.setItem(OFF_KEY, '1')
      localStorage.removeItem(KEY)
    }
  } catch {
    // ignore
  }
}

export function getHistory(): string[] {
  return historyEnabled() ? read() : []
}

export function recordSearch(text: string) {
  const t = text.trim()
  if (!t || !historyEnabled()) return
  write([t, ...read().filter((x) => x !== t)].slice(0, HISTORY_LIMIT))
}

export function clearHistory() {
  write([])
}
