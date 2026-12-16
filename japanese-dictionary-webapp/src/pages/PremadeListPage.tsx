import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getPremadeCatalogue, getPremadeList, type KanjiSummary, type PremadePage, type VocabCandidate } from '../api'
import { createListWithEntries, EntryLimitError, ListLimitError, MAX_LISTS, getLists, type ListEntry } from '../lists/store'
import { describeEntries, entryRoute } from '../lists/entries'
import { strings } from '../strings'

type Entry = { to: string; label: string | null; gloss: string }

function toListEntry(item: VocabCandidate | KanjiSummary): ListEntry {
  return 'character' in item
    ? { type: 'kanji', id: item.character }
    : { type: 'vocabulary', id: String(item.entSeq) }
}

/** One page of premade entries, described with one batch read per type (D177). */
async function describePage(items: (VocabCandidate | KanjiSummary)[]): Promise<Entry[]> {
  const entries = items.map(toListEntry)
  const described = await describeEntries(entries)
  return entries.map((e, i) => ({ to: entryRoute(e), label: described[i]?.label ?? null, gloss: described[i]?.gloss ?? '' }))
}

const COPY_PAGE_SIZE = 100

type Copy =
  | { kind: 'idle' }
  | { kind: 'running'; done: number; total: number }
  | { kind: 'done'; id: string }
  | { kind: 'failed'; message: string }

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
  const [copy, setCopy] = useState<Copy>({ kind: 'idle' })

  async function copyToMyLists() {
    if ((await getLists()).length >= MAX_LISTS) {
      setCopy({ kind: 'failed', message: strings.listLimitReached })
      return
    }
    setCopy({ kind: 'running', done: 0, total: 0 })
    try {
      const entries: ListEntry[] = []
      for (let n = 0, pages = 1; n < pages; n++) {
        const data = await getPremadeList(slug, n, COPY_PAGE_SIZE)
        if (!data) throw new Error('missing')
        pages = data.page.totalPages
        entries.push(...data.content.map(toListEntry))
        setCopy({ kind: 'running', done: entries.length, total: data.page.totalElements })
      }
      const catalogue = await getPremadeCatalogue().catch(() => [])
      const name = catalogue.find((c) => c.slug === slug)?.title ?? slug
      const list = await createListWithEntries(name, entries)
      setCopy({ kind: 'done', id: list.id })
    } catch (err) {
      if (err instanceof ListLimitError) setCopy({ kind: 'failed', message: strings.listLimitReached })
      else if (err instanceof EntryLimitError) setCopy({ kind: 'failed', message: strings.entryLimitReached })
      else setCopy({ kind: 'failed', message: strings.copyError })
    }
  }

  useEffect(() => {
    let live = true
    getPremadeList(slug, pageNumber)
      .then(async (data) => {
        if (!data) return { kind: 'missing' } as State
        const entries = await describePage(data.content)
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
      <p>
        <button className="btn" type="button" disabled={copy.kind === 'running'} onClick={() => void copyToMyLists()}>
          {strings.copyToMyLists}
        </button>
      </p>
      {copy.kind === 'running' && (
        <p>
          <progress aria-label={strings.copyToMyLists} aria-valuenow={copy.done} aria-valuemax={copy.total} value={copy.done} max={Math.max(copy.total, 1)} />{' '}
          <span role="status">{strings.copyProgress(copy.done, copy.total)}</span>
        </p>
      )}
      {copy.kind === 'done' && (
        <p role="status">
          {strings.copyDone} <Link to={`/lists/${copy.id}`}>{strings.copyOpenList}</Link>
        </p>
      )}
      {copy.kind === 'failed' && <p role="alert">{copy.message}</p>}
      {entries.length === 0 && <p>{strings.premadeEmpty}</p>}
      <ul>
        {entries.map((e) => (
          <li key={e.to}>
            {e.label === null ? (
              <span>{strings.entryUnavailable}</span>
            ) : (
              <>
                <Link to={e.to} lang="ja">
                  {e.label}
                </Link>{' '}
                <span>{e.gloss}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      <nav>
        <button className="btn" type="button" disabled={page.number <= 0} onClick={() => go(page.number - 1)}>
          {strings.previousPage}
        </button>{' '}
        <span>{strings.pageOf(page.number + 1, Math.max(page.totalPages, 1))}</span>{' '}
        <button className="btn" type="button" disabled={page.number + 1 >= page.totalPages} onClick={() => go(page.number + 1)}>
          {strings.nextPage}
        </button>
      </nav>
    </section>
  )
}
