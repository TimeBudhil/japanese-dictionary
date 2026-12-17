import { useEffect, useState, type ReactNode } from 'react'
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

type VocabRowProps = { entry: VocabEntry; segments: FuriganaSegment[] | undefined; furigana: boolean; index: number }
type NameRowProps = { entry: NameEntry }
type RowProps = ({ type: 'vocabulary' } & VocabRowProps) | ({ type: 'name' } & NameRowProps)

/** Dispatches to the vocabulary or name row; the two share one headword block (R37.4, R42.2). */
export function EntryRow(props: RowProps) {
  return props.type === 'vocabulary' ? <VocabRow {...props} /> : <NameRow {...props} />
}

/** Headword linking to its page, with the reading beside it unless ruby already shows it. */
function Headword({ entry, to, ruby, readingShown, tag }: { entry: VocabEntry | NameEntry; to: string; ruby?: ReactNode; readingShown?: boolean; tag?: boolean }) {
  const { pathname, search } = useLocation()
  return (
    <div className="entry-headword">
      <Link to={to} state={{ from: `${pathname}${search}` }} lang="ja">
        {ruby ?? entry.kanji[0] ?? entry.readings[0]}
      </Link>
      {tag && <span className="tag">{strings.commonTag}</span>}
      {entry.kanji.length > 0 && !readingShown && (
        <span lang="ja" className="entry-reading">
          {entry.readings[0]}
        </span>
      )}
    </div>
  )
}

/** A vocabulary row: headword (with furigana when on) and numbered senses under part-of-speech labels. */
function VocabRow({ entry, segments, furigana, index }: VocabRowProps) {
  const style = { '--row-index': Math.min(index, 7) } as React.CSSProperties
  return (
    <li className="entry-row" style={style}>
      <Headword entry={entry} to={`/word/${entry.entSeq}`} ruby={segments && <RubyText segments={segments} shown={furigana} />} readingShown={furigana && segments !== undefined} tag={entry.common} />
      <ol className="entry-senses">
        {entry.senses.map((sense, i) => (
          <li key={i}>
            {sense.partsOfSpeech.length > 0 && <span className="pos">{sense.partsOfSpeech.join(strings.glossSeparator)}</span>}
            <span>{sense.glosses.join(strings.listSeparator)}</span>
          </li>
        ))}
      </ol>
    </li>
  )
}

/** A name row: headword and its translations. */
function NameRow({ entry }: NameRowProps) {
  return (
    <li className="entry-row">
      <Headword entry={entry} to={`/name/${entry.entSeq}`} />
      <p className="entry-senses">{entry.translations.join(strings.listSeparator)}</p>
    </li>
  )
}
