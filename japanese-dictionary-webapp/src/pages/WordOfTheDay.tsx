import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getWord, getWordOfTheDay, type VocabEntryDetail } from '../api'
import { strings } from '../strings'

export function WordOfTheDay() {
  const [word, setWord] = useState<VocabEntryDetail | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    getWordOfTheDay()
      .then((c) => getWord(String(c.entSeq)))
      .then(
        (w) => live && setWord(w),
        () => live && setFailed(true),
      )
    return () => {
      live = false
    }
  }, [])

  return (
    <section aria-labelledby="word-of-the-day">
      <h2 id="word-of-the-day">{strings.wordOfTheDay}</h2>
      {failed && <p role="alert">{strings.wordOfTheDayError}</p>}
      {!failed && !word && <p>{strings.loading}</p>}
      {word && (
        <p>
          <Link to={`/word/${word.entSeq}`} lang="ja">
            {word.kanji[0] ?? word.readings[0]}
          </Link>{' '}
          {word.kanji.length > 0 && <span lang="ja">{word.readings[0]}</span>}{' '}
          <span>{word.senses[0]?.glosses.join(strings.glossSeparator)}</span>
        </p>
      )}
    </section>
  )
}
