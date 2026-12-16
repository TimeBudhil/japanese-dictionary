import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getName, type NameDetail } from '../api'
import { strings } from '../strings'
import { ReadingColumn } from './ReadingColumn'

const HAN = /\p{Script=Han}/u

function Writing({ text }: { text: string }) {
  return (
    <span lang="ja">
      {Array.from(text).map((ch, i) =>
        HAN.test(ch) ? (
          <Link key={i} to={`/kanji/${encodeURIComponent(ch)}`} className="kanji-char">
            {ch}
          </Link>
        ) : (
          <span key={i}>{ch}</span>
        ),
      )}
    </span>
  )
}

export function NamePage() {
  const { id = '' } = useParams()
  const [name, setName] = useState<NameDetail | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    getName(id).then(
      (n) => live && setName(n),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [id])

  if (failed) return <p role="alert">{strings.error}</p>
  if (!name) return <p role="status">{strings.loading}</p>

  const heading = name.kanji[0] ?? name.readings[0] ?? ''
  return (
    <ReadingColumn entry={{ type: 'name', id: String(name.entSeq) }}>
      <h2 lang="ja">{heading}</h2>
      {name.kanji.length > 0 && (
        <section>
          <h3>{strings.nameWritings}</h3>
          <ul>
            {name.kanji.map((k) => (
              <li key={k}>
                <Writing text={k} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3>{strings.nameReadings}</h3>
        <ul>
          {name.readings.map((r) => (
            <li key={r} lang="ja">
              {r}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{strings.nameTypes}</h3>
        <ul>
          {name.nameTypes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{strings.nameTranslations}</h3>
        <ul>
          {name.translations.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
    </ReadingColumn>
  )
}
