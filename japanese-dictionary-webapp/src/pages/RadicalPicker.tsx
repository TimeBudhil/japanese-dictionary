import { Fragment, useEffect, useRef, useState } from "react";
import {
  getRadicals,
  searchByRadicals,
  type KanjiSummary,
  type RadicalGroup,
} from "../api";
import "./RadicalPicker.css";
import { strings } from "../strings";
import { radicalForm, radicalName } from "../radicalForms";

/** Radical picker (R21.1): pick radicals, see kanji containing all of them, click one to insert it. */
export function RadicalPicker({ onPick }: { onPick: (kanji: string) => void }) {
  const [groups, setGroups] = useState<RadicalGroup[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [results, setResults] = useState<KanjiSummary[]>([]);
  const [strokes, setStrokes] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [failed, setFailed] = useState(false);
  const loaded = useRef(false);

  // Each selection change refetches the radicals with selected= to grey out dead ends (R39.3, D191).
  // A failed refetch greys nothing; only a failed first load shows the error.
  useEffect(() => {
    let current = true;
    getRadicals(selected).then(
      (g) => {
        if (!current) return;
        loaded.current = true;
        setGroups(g);
      },
      () => {
        if (!current) return;
        if (!loaded.current) setFailed(true);
        setGroups((prev) =>
          prev.map((grp) => ({
            ...grp,
            radicals: grp.radicals.map((r) => ({ ...r, available: true })),
          })),
        );
      },
    );
    return () => {
      current = false;
    };
  }, [selected]);

  useEffect(() => {
    if (selected.length === 0) return;
    let current = true;
    searchByRadicals(selected, { page, size: 100, strokes }).then(
      (r) => {
        if (!current) return;
        setResults((prev) =>
          page === 0 ? r.content : [...prev, ...r.content],
        );
        setTotalPages(r.totalPages);
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [selected, strokes, page]);

  function toggle(radical: string) {
    setSelected((s) =>
      s.includes(radical) ? s.filter((r) => r !== radical) : [...s, radical],
    );
    setStrokes(null);
    setPage(0);
    setResults([]);
  }

  function toggleStrokes(n: number) {
    setStrokes((s) => (s === n ? null : n));
    setPage(0);
    setResults([]);
  }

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
                  const n = k.strokeCount;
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
                  );
                })}
              </ul>
              {page + 1 < totalPages && (
                <button
                  className="btn"
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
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
  );
}
