import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getPremadeList, getWord, type KanjiSummary, type PremadePage, type VocabCandidate } from '../api'
import { strings } from '../strings'

type Entry = { to: string; label: string; gloss: string }

async function toEntry(item: VocabCandidate | KanjiSummary): Promise<Entry> {
  if ('character' in item) {
    return {
      to: `/kanji/${encodeURIComponent(item.character)}`,
      label: item.character,
      gloss: item.meanings.join(strings.glossSeparator),
    }
  }
  const word = await getWord(String(item.entSeq))
  return {
    to: `/word/${item.entSeq}`,
    label: word.kanji[0] ?? word.readings[0],
    gloss: word.senses[0]?.glosses.join(strings.glossSeparator) ?? '',
  }
}

type State =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error' }
  | { kind: 'ready'; page: PremadePage['page']; entries: Entry[] }

export function PremadeListPage() {
  const { slug = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const pageNumber = Math.max(0, Number(params.get('page')) || 0)
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    let live = true
    getPremadeList(slug, pageNumber)
      .then(async (data) => {
        if (!data) return { kind: 'missing' } as State
        const entries = await Promise.all(data.content.map(toEntry))
        return { kind: 'ready', page: data.page, entries } as State
      })
      .then(
        (s) => live && setState(s),
        () => live && setState({ kind: 'error' }),
      )
    return () => {
      live = false
    }
  }, [slug, pageNumber])

  if (state.kind === 'loading') return <p role="status">{strings.loading}</p>
  if (state.kind === 'missing') return <p role="alert">{strings.premadeNotFound}</p>
  if (state.kind === 'error') return <p role="alert">{strings.error}</p>

  const { page, entries } = state
  const go = (n: number) => setParams(n > 0 ? { page: String(n) } : {})
  return (
    <section>
      <p>
        <Link to="/premade">{strings.premadeBack}</Link>
      </p>
      {entries.length === 0 && <p>{strings.premadeEmpty}</p>}
      <ul>
        {entries.map((e) => (
          <li key={e.to}>
            <Link to={e.to} lang="ja">
              {e.label}
            </Link>{' '}
            <span>{e.gloss}</span>
          </li>
        ))}
      </ul>
      <nav>
        <button type="button" disabled={page.number <= 0} onClick={() => go(page.number - 1)}>
          {strings.previousPage}
        </button>{' '}
        <span>{strings.pageOf(page.number + 1, Math.max(page.totalPages, 1))}</span>{' '}
        <button type="button" disabled={page.number + 1 >= page.totalPages} onClick={() => go(page.number + 1)}>
          {strings.nextPage}
        </button>
      </nav>
    </section>
  )
}
