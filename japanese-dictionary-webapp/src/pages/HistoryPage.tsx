import { useState } from 'react'
import { Link } from 'react-router-dom'
import { clearHistory, getHistory, historyEnabled, setHistoryEnabled } from '../searchHistory'
import { parseSearchInput, searchUrl } from '../searchQuery'
import { strings } from '../strings'
import './Rows.css'

export function HistoryPage() {
  const [items, setItems] = useState(getHistory)
  const [enabled, setEnabled] = useState(historyEnabled)

  return (
    <section>
      <h2>{strings.historyTitle}</h2>
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => {
            setHistoryEnabled(e.target.checked)
            setEnabled(e.target.checked)
            setItems(getHistory())
          }}
        />
        {strings.historyKeep}
      </label>
      {!enabled ? (
        <p>{strings.historyOff}</p>
      ) : items.length === 0 ? (
        <p>{strings.historyEmpty}</p>
      ) : (
        <>
          <button className="btn-text"
            type="button"
            onClick={() => {
              clearHistory()
              setItems([])
            }}
          >
            {strings.historyClear}
          </button>
          <ul className="rows" aria-label={strings.historyListLabel}>
            {items.map((q) => (
              <li key={q}>
                <Link className="row-main" to={searchUrl(parseSearchInput(q, [], 'auto'))}>{q}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
