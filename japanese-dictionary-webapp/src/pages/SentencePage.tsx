import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSentence, type Sentence, type SentenceSegment } from '../api'
import { strings } from '../strings'
import { FuriganaToggle, RubyText, fitToSurface } from './Furigana'
import { ReadingColumn } from './ReadingColumn'

function Surface({ segment, shown }: { segment: SentenceSegment; shown: boolean }) {
  const furigana = segment.furigana ?? []
  if (!shown || furigana.length === 0) return <>{segment.surface}</>
  return <RubyText segments={fitToSurface(segment.surface, furigana)} shown />
}

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; sentence: Sentence }

export function SentencePage() {
  const { id = '' } = useParams()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [furigana, setFurigana] = useState(true)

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
    <ReadingColumn entry={{ type: 'sentence', id: String(sentence.id) }}>
      <FuriganaToggle shown={furigana} onToggle={() => setFurigana((v) => !v)} />
      <p lang="ja">{sentence.japanese}</p>
      {sentence.english && <p>{sentence.english}</p>}
      <h2>{strings.sentenceWords}</h2>
      <ul>
        {sentence.segments.map((s, i) => (
          <li key={i}>
            {s.entSeq === null ? (
              <span lang="ja">
                <Surface segment={s} shown={furigana} />
              </span>
            ) : (
              <Link to={`/word/${s.entSeq}`} lang="ja">
                <Surface segment={s} shown={furigana} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </ReadingColumn>
  )
}
