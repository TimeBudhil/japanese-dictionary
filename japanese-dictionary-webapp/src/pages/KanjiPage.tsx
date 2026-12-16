import { useEffect, useState } from 'react'
import './KanjiPage.css'
import { Link, useParams } from 'react-router-dom'
import { getKanji, getWordsUsingKanji, type KanjiDetail, type VocabEntryDetail } from '../api'
import { strings } from '../strings'
import { ReadingColumn } from './ReadingColumn'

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
    <ReadingColumn entry={{ type: 'kanji', id: kanji.character }}>
      <div className="kanji-head">
        <div className="kanji-column">
          <h2 lang="ja">{kanji.character}</h2>
          {kanji.strokePaths.length > 0 ? (
            <StrokeOrder paths={kanji.strokePaths} character={kanji.character} />
          ) : (
            <p>{strings.noStrokeData}</p>
          )}
        </div>
        <table className="kanji-table">
          <tbody>
            <tr>
              <th scope="row">{strings.kanjiMeanings}</th>
              <td>{kanji.meanings.join(strings.glossSeparator)}</td>
            </tr>
            <tr>
              <th scope="row">{strings.kanjiOn}</th>
              <td lang="ja">{kanji.onyomi.join('、')}</td>
            </tr>
            <tr>
              <th scope="row">{strings.kanjiKun}</th>
              <td lang="ja">{kanji.kunyomi.join('、')}</td>
            </tr>
            {kanji.strokeCount != null && (
              <tr>
                <th scope="row">{strings.kanjiStrokes}</th>
                <td>{kanji.strokeCount}</td>
              </tr>
            )}
            {kanji.grade != null && (
              <tr>
                <th scope="row">{strings.kanjiGrade}</th>
                <td>{kanji.grade}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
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
    </ReadingColumn>
  )
}
