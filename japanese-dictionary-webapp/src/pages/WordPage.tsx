import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getWord, type VocabEntryDetail } from '../api'
import { strings } from '../strings'

const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u

function Writing({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((ch, i) =>
        KANJI.test(ch) ? (
          <Link key={i} to={`/kanji/${encodeURIComponent(ch)}`}>
            {ch}
          </Link>
        ) : (
          <span key={i}>{ch}</span>
        ),
      )}
    </>
  )
}

type State = { id: string; word?: VocabEntryDetail; failed?: boolean }

export function WordPage() {
  const { id = '' } = useParams()
  const [state, setState] = useState<State>({ id })

  useEffect(() => {
    let current = true
    getWord(id).then(
      (word) => current && setState({ id, word }),
      () => current && setState({ id, failed: true }),
    )
    return () => {
      current = false
    }
  }, [id])

  if (state.id !== id || (!state.word && !state.failed)) return <p role="status">{strings.loading}</p>
  if (!state.word) return <p role="alert">{strings.error}</p>

  const { word } = state
  const headings = word.kanji.length > 0 ? word.kanji : word.readings
  return (
    <article>
      {headings.map((w) => (
        <h2 key={w} lang="ja">
          <Writing text={w} />
        </h2>
      ))}
      {word.kanji.length > 0 && (
        <p lang="ja">
          {word.readings.join(strings.listSeparator)}
        </p>
      )}
      <ol>
        {word.senses.map((s, i) => (
          <li key={i}>{s.glosses.join(strings.listSeparator)}</li>
        ))}
      </ol>
    </article>
  )
}
