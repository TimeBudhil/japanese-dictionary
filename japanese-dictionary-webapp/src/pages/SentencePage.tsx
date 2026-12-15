import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSentence, type Sentence } from '../api'
import { strings } from '../strings'

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; sentence: Sentence }

export function SentencePage() {
  const { id = '' } = useParams()
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    let live = true
    getSentence(id)
      .then((sentence) => live && setState(sentence ? { kind: 'ready', sentence } : { kind: 'missing' }))
      .catch(() => live && setState({ kind: 'error' }))
    return () => {
      live = false
    }
  }, [id])

  if (state.kind === 'loading') return <p role="status">{strings.sentenceLoading}</p>
  if (state.kind === 'missing') return <p role="alert">{strings.sentenceNotFound}</p>
  if (state.kind === 'error') return <p role="alert">{strings.error}</p>

  const { sentence } = state
  return (
    <article>
      <p lang="ja">{sentence.japanese}</p>
      {sentence.english && <p>{sentence.english}</p>}
      <h2>{strings.sentenceWords}</h2>
      <ul>
        {sentence.segments.map((s, i) => (
          <li key={i}>
            {s.entSeq === null ? (
              <span lang="ja">{s.surface}</span>
            ) : (
              <Link to={`/word/${s.entSeq}`} lang="ja">
                {s.surface}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </article>
  )
}
