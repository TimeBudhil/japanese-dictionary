import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSentencesForWord, getWord, type SentenceSummary, type VocabEntryDetail } from '../api'
import { strings } from '../strings'
import { FuriganaToggle, RubyText } from './Furigana'
import { ReadingColumn } from './ReadingColumn'

const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u

function KanjiLinks({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((ch, i) =>
        KANJI.test(ch) ? (
          <Link key={i} to={`/kanji/${encodeURIComponent(ch)}`} className="kanji-char">
            {ch}
          </Link>
        ) : (
          <span key={i}>{ch}</span>
        ),
      )}
    </>
  )
}

function Writing({ text, word, furigana }: { text: string; word: VocabEntryDetail; furigana: boolean }) {
  const form = word.furigana?.find((f) => f.writing === text)
  if (!form) return <KanjiLinks text={text} />
  return <RubyText segments={form.segments} shown={furigana} renderText={(t) => <KanjiLinks text={t} />} />
}

type Sentences = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; items: SentenceSummary[] }

/** Tries each writing, then each reading, and returns the first non-empty page (D97). */
async function firstSentences(word: VocabEntryDetail): Promise<SentenceSummary[]> {
  for (const headword of [...word.kanji, ...word.readings]) {
    const items = await getSentencesForWord(headword)
    if (items.length > 0) return items
  }
  return []
}

function ExampleSentences({ word }: { word: VocabEntryDetail }) {
  const [state, setState] = useState<Sentences>({ kind: 'loading' })

  useEffect(() => {
    let live = true
    firstSentences(word).then(
      (items) => live && setState({ kind: 'ready', items }),
      () => live && setState({ kind: 'error' }),
    )
    return () => {
      live = false
    }
  }, [word])

  return (
    <section>
      <h3>{strings.exampleSentences}</h3>
      {state.kind === 'loading' && <p role="status">{strings.loading}</p>}
      {state.kind === 'error' && <p role="alert">{strings.exampleSentencesError}</p>}
      {state.kind === 'ready' && state.items.length === 0 && <p>{strings.noExampleSentences}</p>}
      {state.kind === 'ready' && state.items.length > 0 && (
        <ul>
          {state.items.map((s) => (
            <li key={s.id}>
              <Link to={`/sentence/${s.id}`} lang="ja">
                {s.japanese}
              </Link>
              {s.english && <p>{s.english}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

type State = { id: string; word?: VocabEntryDetail; failed?: boolean }

export function WordPage() {
  const { id = '' } = useParams()
  const [state, setState] = useState<State>({ id })
  const [furigana, setFurigana] = useState(true)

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
    <ReadingColumn entry={{ type: 'vocabulary', id: String(word.entSeq) }}>
      <FuriganaToggle shown={furigana} onToggle={() => setFurigana((v) => !v)} />
      {headings.map((w) => (
        <h2 key={w} lang="ja">
          <Writing text={w} word={word} furigana={furigana} />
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
      <ExampleSentences word={word} />
    </ReadingColumn>
  )
}
