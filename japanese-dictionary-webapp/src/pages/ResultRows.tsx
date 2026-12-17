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

type RowProps =
  | { type: 'vocabulary'; entry: VocabEntry; segments: FuriganaSegment[] | undefined; furigana: boolean; index: number }
  | { type: 'name'; entry: NameEntry }

/**
 * One result row, shared by vocabulary and name hits (R37.4, R42.2): headword linking to its page
 * with the reading beside it, then numbered senses under part-of-speech labels (vocabulary) or the
 * translations (names).
 */
export function EntryRow(props: RowProps) {
  const { pathname, search } = useLocation()
  const { entry } = props
  const vocab = props.type === 'vocabulary' ? props : null
  const headword = entry.kanji[0] ?? entry.readings[0]
  const showRuby = vocab !== null && vocab.furigana && vocab.segments !== undefined
  const style = vocab ? ({ '--row-index': Math.min(vocab.index, 7) } as React.CSSProperties) : undefined
  return (
    <li className="entry-row" style={style}>
      <div className="entry-headword">
        <Link to={`/${props.type === 'vocabulary' ? 'word' : 'name'}/${entry.entSeq}`} state={{ from: `${pathname}${search}` }} lang="ja">
          {vocab?.segments ? <RubyText segments={vocab.segments} shown={vocab.furigana} /> : headword}
        </Link>
        {vocab?.entry.common && <span className="tag">{strings.commonTag}</span>}
        {entry.kanji.length > 0 && !showRuby && (
          <span lang="ja" className="entry-reading">
            {entry.readings[0]}
          </span>
        )}
      </div>
      {props.type === 'vocabulary' ? (
        <ol className="entry-senses">
          {props.entry.senses.map((sense, i) => (
            <li key={i}>
              {sense.partsOfSpeech.length > 0 && <span className="pos">{sense.partsOfSpeech.join(strings.glossSeparator)}</span>}
              <span>{sense.glosses.join(strings.listSeparator)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="entry-senses">{props.entry.translations.join(strings.listSeparator)}</p>
      )}
    </li>
  )
}
