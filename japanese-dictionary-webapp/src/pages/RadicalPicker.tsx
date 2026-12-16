import { useEffect, useState } from 'react'
import { getRadicals, searchByRadicals, type KanjiSummary, type RadicalGroup } from '../api'
import { strings } from '../strings'

/** Radical picker (R21.1): pick radicals, see kanji containing all of them, click one to insert it. */
export function RadicalPicker({ onPick }: { onPick: (kanji: string) => void }) {
  const [open, setOpen] = useState(false)
  const [groups, setGroups] = useState<RadicalGroup[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [results, setResults] = useState<KanjiSummary[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open || groups.length > 0) return
    getRadicals().then(setGroups, () => setFailed(true))
  }, [open, groups.length])

  useEffect(() => {
    if (selected.length === 0) return
    let current = true
    searchByRadicals(selected).then(
      (r) => current && setResults(r),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [selected])

  function toggle(radical: string) {
    setSelected((s) => (s.includes(radical) ? s.filter((r) => r !== radical) : [...s, radical]))
  }

  return (
    <>
      <button className="btn-icon" type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {strings.radicalPickerButton}
      </button>
      {open && (
        <section aria-label={strings.radicalPickerHeading}>
          {failed && <p role="alert">{strings.error}</p>}
          {groups.map((g) => (
            <div key={g.strokeCount} role="group" aria-label={strings.radicalGroupLabel(g.strokeCount)}>
              <span aria-hidden="true">{g.strokeCount}</span>
              {g.radicals.map((r) => (
                <button className="btn"
                  key={r.character}
                  type="button"
                  lang="ja"
                  aria-pressed={selected.includes(r.character)}
                  onClick={() => toggle(r.character)}
                >
                  {r.character}
                </button>
              ))}
            </div>
          ))}
          {selected.length > 0 &&
            (results.length > 0 ? (
              <ul aria-label={strings.radicalResultsLabel}>
                {results.map((k) => (
                  <li key={k.character}>
                    <button className="btn" type="button" lang="ja" onClick={() => onPick(k.character)}>
                      {k.character}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{strings.radicalNoMatches}</p>
            ))}
        </section>
      )}
    </>
  )
}
