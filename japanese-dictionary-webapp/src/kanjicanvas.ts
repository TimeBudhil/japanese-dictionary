/** Typed access to the vendored KanjiCanvas (MIT, D114/D161). Recognition runs in the browser. */
export interface KanjiCanvasApi {
  init(id: string): void
  erase(id: string): void
  deleteLast(id: string): void
  /** Returns the best 10 candidates, each followed by two spaces. */
  recognize(id: string): string
}

let loading: Promise<KanjiCanvasApi> | undefined

/** Loads the recogniser and its 6 MB reference patterns the first time the pad opens. */
export function loadKanjiCanvas(): Promise<KanjiCanvasApi> {
  loading ??= (async () => {
    await import('./vendor/kanjicanvas/kanji-canvas.js')
    await import('./vendor/kanjicanvas/ref-patterns.js')
    return (window as unknown as { KanjiCanvas: KanjiCanvasApi }).KanjiCanvas
  })()
  return loading
}

export function parseCandidates(recognized: string): string[] {
  return recognized.split(/\s+/).filter(Boolean)
}
