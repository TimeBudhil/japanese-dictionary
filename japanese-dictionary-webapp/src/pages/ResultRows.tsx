import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getWordsInBatches, type FuriganaSegment, type NameEntry, type VocabEntry } from '../api'
import { strings } from '../strings'
import { RubyText } from './Furigana'

/**
 * The furigana of a results page's headwords: one batch read for the whole page (D177), keyed by
 * entry; rows show plain text until it arrives, and none if it fails.
 */
export function useResultFurigana(entries: VocabEntry[]): Map<number, FuriganaSegment[]> {
  const ids = entries.map((e) => e.entSeq)
  const key = ids.join(',')
  const [found, setFound] = useState<{ key: string; segments: Map<number, FuriganaSegment[]> } | null>(null)
  useEffect(() => {
    if (ids.length === 0) return
    let live = true
    const headwords = new Map(entries.map((e) => [e.entSeq, e.kanji[0] ?? e.readings[0]]))
    getWordsInBatches(ids)
      .then((words) => {
        const segments = new Map<number, FuriganaSegment[]>()
        for (const w of words) {
          const hit = w.furigana?.find((f) => f.writing === headwords.get(w.entSeq))
          if (hit) segments.set(w.entSeq, hit.segments)
        }
        if (live) setFound({ key, segments })
      })
      .catch(() => {})
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the entries' ids
  }, [key])
  return found?.key === key ? found.segments : NONE
}

const NONE = new Map<number, FuriganaSegment[]>()

/** One vocabulary row: furigana headword, then numbered senses under part-of-speech labels (R37.4). */
export function VocabRow({ entry, segments, furigana, index }: { entry: VocabEntry; segments: FuriganaSegment[] | undefined; furigana: boolean; index: number }) {
  const { pathname, search } = useLocation()
  const headword = entry.kanji[0] ?? entry.readings[0]
  const showRuby = furigana && segments !== undefined
  return (
    <li className="entry-row" style={{ '--row-index': Math.min(index, 7) } as React.CSSProperties}>
      <div className="entry-headword">
        <Link to={`/word/${entry.entSeq}`} state={{ from: `${pathname}${search}` }} lang="ja">
          {segments ? <RubyText segments={segments} shown={furigana} /> : headword}
        </Link>
        {entry.common && <span className="tag">{strings.commonTag}</span>}
        {entry.kanji.length > 0 && !showRuby && (
          <span lang="ja" className="entry-reading">
            {entry.readings[0]}
          </span>
        )}
      </div>
      <ol className="entry-senses">
        {entry.senses.map((sense, i) => (
          <li key={i}>
            {sense.partsOfSpeech.length > 0 && (
              <span className="pos">{sense.partsOfSpeech.join(strings.glossSeparator)}</span>
            )}
            <span>{sense.glosses.join(strings.listSeparator)}</span>
          </li>
        ))}
      </ol>
    </li>
  )
}

/** A name hit keeps its own row (R37.4). */
export function NameRow({ entry }: { entry: NameEntry }) {
  const { pathname, search } = useLocation()
  return (
    <li className="entry-row">
      <div className="entry-headword">
        <Link to={`/name/${entry.entSeq}`} state={{ from: `${pathname}${search}` }} lang="ja">
          {entry.kanji[0] ?? entry.readings[0]}
        </Link>
        {entry.kanji.length > 0 && (
          <span lang="ja" className="entry-reading">
            {entry.readings[0]}
          </span>
        )}
      </div>
      <p className="entry-senses">{entry.translations.join(strings.listSeparator)}</p>
    </li>
  )
}
