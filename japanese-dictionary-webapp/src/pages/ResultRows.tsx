import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getWord, type FuriganaSegment, type NameEntry, type VocabEntry } from '../api'
import { strings } from '../strings'
import { RubyText } from './Furigana'

/** The furigana of the headword, fetched from the word's detail; the row shows plain text until it arrives. */
function useHeadwordFuriganaSegments(entSeq: number, headword: string): FuriganaSegment[] | null {
  const [state, setState] = useState<{ entSeq: number; segments: FuriganaSegment[] | null } | null>(null)
  useEffect(() => {
    let live = true
    getWord(String(entSeq))
      .then((w) => live && setState({ entSeq, segments: w.furigana?.find((f) => f.writing === headword)?.segments ?? null }))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [entSeq, headword])
  return state?.entSeq === entSeq ? state.segments : null
}

/** One vocabulary row: furigana headword, then numbered senses under part-of-speech labels (R37.4). */
export function VocabRow({ entry, furigana, index }: { entry: VocabEntry; furigana: boolean; index: number }) {
  const { pathname, search } = useLocation()
  const headword = entry.kanji[0] ?? entry.readings[0]
  const segments = useHeadwordFuriganaSegments(entry.entSeq, headword)
  const showRuby = furigana && segments !== null
  return (
    <li className="entry-row" style={{ '--row-index': Math.min(index, 7) } as React.CSSProperties}>
      <div className="entry-headword">
        <Link to={`/word/${entry.entSeq}`} state={{ from: `${pathname}${search}` }} lang="ja">
          {segments ? <RubyText segments={segments} shown={furigana} /> : headword}
        </Link>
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
