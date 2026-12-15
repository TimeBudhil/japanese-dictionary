import { useEffect, useState } from 'react'
import './KanjiPage.css'
import { Link, useParams } from 'react-router-dom'
import { getKanji, getWordsUsingKanji, type KanjiDetail, type VocabEntryDetail } from '../api'
import { strings } from '../strings'

const STROKE_SECONDS = 0.6

function StrokeOrder({ paths, character }: { paths: string[]; character: string }) {
  return (
    <svg
      role="img"
      aria-label={strings.strokeOrderLabel(character)}
      viewBox="0 0 109 109"
      width="200"
      height="200"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          className="stroke"
          style={{ animationDelay: `${i * STROKE_SECONDS}s`, animationDuration: `${STROKE_SECONDS}s` }}
        />
      ))}
    </svg>
  )
}

export function KanjiPage() {
  const { char = '' } = useParams()
  return <KanjiContent key={char} char={char} />
}

function KanjiContent({ char }: { char: string }) {
  const [kanji, setKanji] = useState<KanjiDetail | null>(null)
  const [words, setWords] = useState<VocabEntryDetail[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let current = true
    getKanji(char)
      .then((k) => current && setKanji(k))
      .catch(() => current && setFailed(true))
    getWordsUsingKanji(char)
      .then((w) => current && setWords(w))
      .catch(() => current && setFailed(true))
    return () => {
      current = false
    }
  }, [char])

  if (failed) return <p role="alert">{strings.error}</p>
  if (!kanji) return <p role="status">{strings.loading}</p>

  return (
    <article>
      <Link to="/">{strings.backToSearch}</Link>
      <h2 lang="ja">{kanji.character}</h2>
      <p>{kanji.meanings.join(', ')}</p>
      <p>
        {strings.onyomi} <span lang="ja">{kanji.onyomi.join('、')}</span>
      </p>
      <p>
        {strings.kunyomi} <span lang="ja">{kanji.kunyomi.join('、')}</span>
      </p>
      {kanji.strokePaths.length > 0 ? (
        <StrokeOrder paths={kanji.strokePaths} character={kanji.character} />
      ) : (
        <p>{strings.noStrokeData}</p>
      )}
      <h3 id="kanji-words">{strings.commonWords}</h3>
      <ul aria-labelledby="kanji-words">
        {words.map((w) => (
          <li key={w.entSeq}>
            <Link to={`/word/${w.entSeq}`} lang="ja">
              {w.kanji[0] ?? w.readings[0]}
            </Link>{' '}
            <span lang="ja">{w.readings[0]}</span>
          </li>
        ))}
      </ul>
    </article>
  )
}
