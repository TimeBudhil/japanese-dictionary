import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getPremadeCatalogue, type PremadeSummary } from '../api'
import { strings } from '../strings'

type Family = keyof typeof strings.premadeFamilies

const ORDER: Family[] = ['jlpt', 'joyo', 'oldJlpt', 'kanjiOther', 'pos', 'other']

/** Groups by slug family in the client (D166, D160): the slug prefix names the kind. */
export function familyOf(list: PremadeSummary): Family {
  if (list.slug.startsWith('jlpt-')) return 'jlpt'
  if (list.slug.startsWith('joyo')) return 'joyo'
  if (list.slug.startsWith('old-jlpt-')) return 'oldJlpt'
  if (list.kind === 'KANJI') return 'kanjiOther'
  if (list.slug.startsWith('pos-')) return 'pos'
  return 'other'
}

type State = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; lists: PremadeSummary[] }

export function PremadeCatalogue() {
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    let live = true
    getPremadeCatalogue().then(
      (lists) => live && setState({ kind: 'ready', lists }),
      () => live && setState({ kind: 'error' }),
    )
    return () => {
      live = false
    }
  }, [])

  if (state.kind === 'loading') return <p role="status">{strings.premadeLoading}</p>
  if (state.kind === 'error') return <p role="alert">{strings.premadeError}</p>

  return (
    <div>
      <h2>{strings.premadeTitle}</h2>
      {ORDER.map((family) => {
        const lists = state.lists.filter((l) => familyOf(l) === family)
        if (lists.length === 0) return null
        const id = `premade-${family}`
        return (
          <section key={family} aria-labelledby={id}>
            <h3 id={id}>{strings.premadeFamilies[family]}</h3>
            <ul>
              {lists.map((l) => (
                <li key={l.slug}>
                  <Link to={`/premade/${l.slug}`}>{l.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
