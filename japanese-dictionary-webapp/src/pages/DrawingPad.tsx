import { useEffect, useRef, useState } from 'react'
import { loadKanjiCanvas, parseCandidates, type KanjiCanvasApi } from '../kanjicanvas'
import { strings } from '../strings'

const CANVAS_ID = 'drawing-pad-canvas'
const CANVAS_SIZE = 300

/** The drawing pad (R21.3): recognizes a drawn kanji in the browser and offers candidates (D114, D115). */
export function DrawingPad({ onPick, onClose }: { onPick: (kanji: string) => void; onClose: () => void }) {
  const api = useRef<KanjiCanvasApi | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [candidates, setCandidates] = useState<string[]>([])

  useEffect(() => {
    let alive = true
    void loadKanjiCanvas().then((kc) => {
      if (!alive) return
      api.current = kc
      setReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (ready) {
      api.current?.init(CANVAS_ID)
      canvas.current?.focus()
    }
  }, [ready])

  function recognize() {
    if (api.current) setCandidates(parseCandidates(api.current.recognize(CANVAS_ID)))
  }

  function undo() {
    api.current?.deleteLast(CANVAS_ID)
    recognize()
  }

  function clear() {
    api.current?.erase(CANVAS_ID)
    setCandidates([])
  }

  return (
    <section
      aria-label={strings.drawTitle}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
    >
      <p>{strings.drawHint}</p>
      {!ready && <p role="status">{strings.drawLoading}</p>}
      {ready && (
      <canvas
        ref={canvas}
        id={CANVAS_ID}
        tabIndex={0}
        role="img"
        aria-label={strings.drawCanvas}
        data-stroke-numbers="false"
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="drawing-pad-canvas"
        style={{ touchAction: 'none' }}
        onMouseUp={recognize}
        onTouchEnd={recognize}
      />
      )}
      <div>
        <button className="btn" type="button" onClick={undo} disabled={!ready}>
          {strings.drawUndo}
        </button>
        <button className="btn" type="button" onClick={clear} disabled={!ready}>
          {strings.drawClear}
        </button>
        <button className="btn" type="button" onClick={onClose}>
          {strings.drawClose}
        </button>
      </div>
      {candidates.length > 0 ? (
        <ul aria-label={strings.drawCandidates}>
          {candidates.map((c) => (
            <li key={c}>
              <button className="btn" type="button" lang="ja" onClick={() => onPick(c)}>
                {c}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>{strings.drawNoCandidates}</p>
      )}
    </section>
  )
}
