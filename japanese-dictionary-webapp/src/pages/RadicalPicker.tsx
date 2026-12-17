import { Fragment } from 'react'
import './RadicalPicker.css'
import { strings } from '../strings'
import { radicalForm, radicalName } from '../radicalForms'
import { useRadicalSearch } from './useRadicalSearch'

/** Radical picker (R21.1): pick radicals, see kanji containing all of them, click one to insert it. */
export function RadicalPicker({ onPick }: { onPick: (kanji: string) => void }) {
  const { groups, selected, results, strokes, page, totalPages, failed, toggle, toggleStrokes, nextPage } = useRadicalSearch()

  return (
    <div className="radical-picker">
      {failed && <p role="alert">{strings.error}</p>}
      {selected.length > 0 && (
        <div className="radical-matches">
          {results.length > 0 ? (
            <>
              <ul
                className="kanji-grid"
                aria-label={strings.radicalResultsLabel}
              >
                {results.map((k, i) => {
                  const n = k.strokeCount
                  return (
                    <Fragment key={k.character}>
                      {n !== null &&
                        (i === 0 || results[i - 1].strokeCount !== n) && (
                          <li className="kanji-grid-heading">
                            <button
                              className="btn-text"
                              type="button"
                              aria-pressed={strokes === n}
                              onClick={() => toggleStrokes(n)}
                            >
                              {strings.radicalGroupLabel(n)}
                            </button>
                          </li>
                        )}
                      <li>
                        <button
                          className="btn"
                          type="button"
                          lang="ja"
                          onClick={() => onPick(k.character)}
                        >
                          {k.character}
                        </button>
                      </li>
                    </Fragment>
                  )
                })}
              </ul>
              {page + 1 < totalPages && (
                <button
                  className="btn"
                  type="button"
                  onClick={() => nextPage()}
                >
                  {strings.radicalMore}
                </button>
              )}
            </>
          ) : (
            results.length === 0 &&
            totalPages === 0 && <p>{strings.radicalNoMatches}</p>
          )}
        </div>
      )}
      <div className="radical-groups">
        {groups.map((g) => (
          <div
            key={g.strokeCount}
            role="group"
            aria-label={strings.radicalGroupLabel(g.strokeCount)}
          >
            <span aria-hidden="true">{g.strokeCount}</span>
            <div className="radical-cells">
              {g.radicals.map((r) => (
                <button
                  className="btn radical-cell"
                  key={r.character}
                  type="button"
                  lang="ja"
                  aria-label={radicalName(r.character)}
                  aria-pressed={selected.includes(r.character)}
                  disabled={
                    r.available === false && !selected.includes(r.character)
                  }
                  onClick={() => toggle(r.character)}
                >
                  {radicalForm(r.character)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
