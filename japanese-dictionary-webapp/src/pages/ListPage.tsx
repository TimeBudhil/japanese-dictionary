import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'

import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ImportRefusedError, exportList, readImportFile, getKanjiByChars, getNamesByIds, getSentencesByIds, getWordsByIds } from '../api'
import type { ExportFormat } from '../api'
import { importFileProblem, MAX_IMPORT_ROWS } from '../lists/importCheck'
import { matchRows, type RowIssue } from '../lists/importMatch'
import { backFields, chosenFields, loadChoice, OFFERED_FIELDS, saveChoice, type FieldChoice, type Side } from '../lists/exportFields'
import { addEntry, createListWithEntries, EntryLimitError, getList, ListLimitError, removeEntry, type DeviceList, type ListEntry } from '../lists/store'
import { strings } from '../strings'

/** What a finished import leaves for the list it made: the rows task 23's report shows (R19.2, R23.3). */
export interface ImportLocationState {
  imported: number
  issues: RowIssue[]
}

/** List pages show 50 entries a page (D177). */
export const PAGE_SIZE = 50

type Row = { entry: ListEntry; to: string; label: string | null; gloss: string }

const key = (e: ListEntry) => `${e.type}:${e.id}`

function linkFor(e: ListEntry): string {
  const id = encodeURIComponent(e.id)
  return e.type === 'kanji' ? `/kanji/${id}` : e.type === 'name' ? `/name/${id}` : e.type === 'sentence' ? `/sentence/${id}` : `/word/${id}`
}

const join = (xs: string[]) => xs.join(strings.glossSeparator)

/** One batch read per type, then each entry's label and gloss in list order; unknown ids come back unavailable (D177). */
async function describe(entries: ListEntry[]): Promise<Row[]> {
  const ofType = (t: string) => entries.filter((e) => e.type === t).map((e) => e.id)
  const [words, kanji, names, sentences] = await Promise.all([
    getWordsByIds(ofType('vocabulary').map(Number)),
    getKanjiByChars(ofType('kanji')),
    getNamesByIds(ofType('name').map(Number)),
    getSentencesByIds(ofType('sentence').map(Number)),
  ])
  const found = new Map<string, { label: string; gloss: string }>()
  for (const w of words) {
    found.set(`vocabulary:${w.entSeq}`, { label: w.kanji[0] ?? w.readings[0], gloss: join(w.senses[0]?.glosses ?? []) })
  }
  for (const k of kanji) found.set(`kanji:${k.character}`, { label: k.character, gloss: join(k.meanings) })
  for (const n of names) found.set(`name:${n.entSeq}`, { label: n.kanji[0] ?? n.readings[0], gloss: join(n.translations) })
  for (const s of sentences) found.set(`sentence:${s.id}`, { label: s.japanese, gloss: s.english ?? '' })
  return entries.map((entry) => {
    const hit = found.get(key(entry))
    return { entry, to: linkFor(entry), label: hit?.label ?? null, gloss: hit?.gloss ?? '' }
  })
}

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; list: DeviceList; rows: Row[] }

/** A device list's entries, 50 a page, with add and remove (R17.2, R17.4, R17.5). */
export function ListPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const pageNumber = Math.max(0, Number(params.get('page')) || 0)
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [message, setMessage] = useState<string | null>(null)
  const [type, setType] = useState('vocabulary')
  const [entryId, setEntryId] = useState('')
  const [importNote, setImportNote] = useState<{ role: 'status' | 'alert'; text: string } | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const arrived = (useLocation().state as ImportLocationState | null) ?? null
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const matching = useRef<AbortController | null>(null)
  const [choice, setChoice] = useState<FieldChoice>(loadChoice)

  const load = useCallback(async (): Promise<State> => {
    const list = await getList(id)
    if (!list) return { kind: 'missing' }
    const start = pageNumber * PAGE_SIZE
    return { kind: 'ready', list, rows: await describe(list.entries.slice(start, start + PAGE_SIZE)) }
  }, [id, pageNumber])

  useEffect(() => {
    let live = true
    load().then(
      (s) => live && setState(s),
      () => live && setState({ kind: 'error' }),
    )
    return () => {
      live = false
    }
  }, [load])

  async function reload() {
    setState(await load())
  }

  async function onAdd(e: FormEvent) {
    e.preventDefault()
    const value = entryId.trim()
    if (!value) return
    try {
      const result = await addEntry(id, { type, id: value })
      setMessage(result === 'exists' ? strings.entryAlreadyInList : null)
      if (result === 'added') setEntryId('')
    } catch (err) {
      if (!(err instanceof EntryLimitError)) throw err
      setMessage(strings.entryLimitReached)
    }
    await reload()
  }

  function onSide(type: string, field: string, side: Side) {
    const next = { ...choice, [type]: { ...choice[type], [field]: side } }
    setChoice(next)
    saveChoice(next)
  }

  async function onExport(list: DeviceList, format: ExportFormat, fields: Record<string, string[]>, back?: Record<string, string[]>) {
    try {
      const file = await exportList(list.entries, format, fields, back)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = `${list.name}.${format}`
      link.click()
      URL.revokeObjectURL(link.href)
      setMessage(null)
    } catch {
      setMessage(strings.exportFailed)
    }
  }

  /** Pre-checks the file, reads it into rows through the services, matches the rows and makes a new list from them (D176). */
  async function onImportFile(file: File) {
    const problem = importFileProblem(file)
    if (problem) return setImportNote({ role: 'alert', text: problem })
    setImportNote(null)
    const controller = new AbortController()
    try {
      const imported = await readImportFile(file)
      if (imported.rows.length > MAX_IMPORT_ROWS) return setImportNote({ role: 'alert', text: strings.importTooManyRows })
      matching.current = controller
      setProgress({ done: 0, total: imported.rows.length })
      const { entries, issues } = await matchRows(imported, {
        signal: controller.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      })
      if (entries.length === 0) return setImportNote({ role: 'status', text: strings.importNothingMatched })
      const made = await createListWithEntries(file.name.replace(/\.[^.]*$/, ''), entries)
      const state: ImportLocationState = { imported: made.entries.length, issues }
      navigate(`/lists/${made.id}`, { state })
    } catch (err) {
      if (controller.signal.aborted) setImportNote({ role: 'status', text: strings.importCancelled })
      else if (err instanceof ListLimitError) setImportNote({ role: 'alert', text: strings.listLimitReached })
      else if (err instanceof EntryLimitError) setImportNote({ role: 'alert', text: strings.entryLimitReached })
      else setImportNote({ role: 'alert', text: err instanceof ImportRefusedError && err.message ? err.message : strings.importFailed })
    } finally {
      matching.current = null
      setProgress(null)
    }
  }

  async function onRemove(entry: ListEntry) {
    await removeEntry(id, entry)
    setMessage(null)
    await reload()
  }

  if (state.kind === 'loading') return <p role="status">{strings.loading}</p>
  if (state.kind === 'missing') return <p role="alert">{strings.listNotFound}</p>
  if (state.kind === 'error') return <p role="alert">{strings.error}</p>

  const { list, rows } = state
  const totalPages = Math.max(1, Math.ceil(list.entries.length / PAGE_SIZE))
  const typesInList = Object.keys(OFFERED_FIELDS).filter((t) => list.entries.some((e) => e.type === t))
  const fields = chosenFields(choice, typesInList)
  const nothingPicked = typesInList.every((t) => fields[t].length === 0)
  const back = backFields(choice, typesInList)
  const noFront = !nothingPicked && typesInList.some((t) => fields[t].length === back[t].length)
  const go = (n: number) => setParams(n > 0 ? { page: String(n) } : {})
  return (
    <section aria-labelledby="list-heading">
      <p>
        <Link to="/lists">{strings.allLists}</Link>
      </p>
      <h2 id="list-heading">{list.name}</h2>
      <p>{strings.entryCount(list.entries.length)}</p>
      <form onSubmit={(e) => void onAdd(e)}>
        <label htmlFor="entry-type">{strings.entryTypeLabel}</label>
        <select id="entry-type" value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(strings.entryTypes).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label htmlFor="entry-id">{strings.entryIdLabel}</label>
        <input id="entry-id" value={entryId} onChange={(e) => setEntryId(e.target.value)} />
        <button type="submit">{strings.addEntry}</button>
      </form>
      {list.entries.length === 0 ? (
        <p>{strings.exportEmpty}</p>
      ) : (
        <>
          <fieldset>
            <legend>{strings.exportFieldsHeading}</legend>
            {typesInList.map((t) => (
              <fieldset key={t}>
                <legend>{strings.exportFieldsFor(strings.entryTypes[t as keyof typeof strings.entryTypes])}</legend>
                {OFFERED_FIELDS[t].map((f) => (
                  <p key={f}>
                    <label htmlFor={`field-${t}-${f}`}>{strings.exportFields[f]}</label>{' '}
                    <select
                      id={`field-${t}-${f}`}
                      aria-label={strings.fieldSide(strings.entryTypes[t as keyof typeof strings.entryTypes], strings.exportFields[f])}
                      value={choice[t][f]}
                      onChange={(e) => onSide(t, f, e.target.value as Side)}
                    >
                      {(['front', 'back', 'off'] as Side[]).map((s) => (
                        <option key={s} value={s}>
                          {strings.sides[s]}
                        </option>
                      ))}
                    </select>
                  </p>
                ))}
              </fieldset>
            ))}
          </fieldset>
          {nothingPicked && <p id="export-hint">{strings.exportNoFields}</p>}
          {noFront && <p id="anki-hint">{strings.exportNoFront}</p>}
          <p>
            <button type="button" disabled={nothingPicked} aria-describedby={nothingPicked ? 'export-hint' : undefined} onClick={() => void onExport(list, 'csv', fields)}>
              {strings.exportCsv}
            </button>{' '}
            <button type="button" disabled={nothingPicked} aria-describedby={nothingPicked ? 'export-hint' : undefined} onClick={() => void onExport(list, 'tsv', fields)}>
              {strings.exportTsv}
            </button>{' '}
            <button
              type="button"
              disabled={nothingPicked || noFront}
              aria-describedby={nothingPicked ? 'export-hint' : noFront ? 'anki-hint' : undefined}
              onClick={() => void onExport(list, 'apkg', fields, back)}
            >
              {strings.exportAnki}
            </button>
          </p>
        </>
      )}
      <p>
        <button type="button" onClick={() => picker.current?.click()}>
          {strings.importButton}
        </button>
        <input
          ref={picker}
          type="file"
          hidden
          aria-label={strings.importFileLabel}
          accept=".csv,.tsv,.apkg"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void onImportFile(file)
          }}
        />
      </p>
      {progress && (
        <p>
          <progress aria-label={strings.importProgressLabel} value={progress.done} max={Math.max(progress.total, 1)} />{' '}
          <span role="status">{strings.importProgress(progress.done, progress.total)}</span>{' '}
          <button type="button" onClick={() => matching.current?.abort()}>
            {strings.cancel}
          </button>
        </p>
      )}
      {arrived && <p role="status">{strings.importDone(arrived.imported, arrived.issues.length)}</p>}
      {arrived && arrived.issues.length > 0 && (
        <section aria-labelledby="import-report-heading">
          <h3 id="import-report-heading">{strings.importReportHeading}</h3>
          <ul>
            {arrived.issues.map((issue) => (
              <li key={issue.line}>
                <strong>{strings.importReportLine(issue.line)}</strong> <span lang="ja">{issue.cells.join(strings.glossSeparator)}</span>{' '}
                <em>{issue.reason === 'ambiguous' ? strings.importReasonAmbiguous : strings.importReasonNone}</em>
              </li>
            ))}
          </ul>
        </section>
      )}
      {importNote && <p role={importNote.role}>{importNote.text}</p>}
      {message && <p role="alert">{message}</p>}
      <ul>
        {rows.map((r) => (
          <li key={key(r.entry)}>
            {r.label === null ? (
              <span>{strings.entryUnavailable}</span>
            ) : (
              <>
                <Link to={r.to} lang="ja">
                  {r.label}
                </Link>{' '}
                <span>{r.gloss}</span>
              </>
            )}{' '}
            <button type="button" aria-label={strings.removeEntry(r.entry.id)} onClick={() => void onRemove(r.entry)}>
              {strings.delete}
            </button>
          </li>
        ))}
      </ul>
      <nav>
        <button type="button" disabled={pageNumber <= 0} onClick={() => go(pageNumber - 1)}>
          {strings.previousPage}
        </button>{' '}
        <span>{strings.pageOf(pageNumber + 1, totalPages)}</span>{' '}
        <button type="button" disabled={pageNumber + 1 >= totalPages} onClick={() => go(pageNumber + 1)}>
          {strings.nextPage}
        </button>
      </nav>
    </section>
  )
}
