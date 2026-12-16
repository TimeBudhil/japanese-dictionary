import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { ListEntry } from '../lists/store'
import { strings } from '../strings'
import { AddToList } from './AddToList'
import './ReadingColumn.css'

/** The calm reading column of the word, kanji, name and sentence pages, with a breadcrumb back
 *  to the search it was opened from (R37.5, D164). Opened directly, the breadcrumb goes home. */
export function ReadingColumn({ children, entry }: { children: ReactNode; entry: ListEntry }) {
  const { state } = useLocation() as { state: { from?: string } | null }
  const from = typeof state?.from === 'string' && state.from.startsWith('/search') ? state.from : null
  return (
    <article className="reading-column">
      <nav aria-label={strings.breadcrumbLabel}>
        <Link to={from ?? '/'}>{from ? strings.breadcrumbResults : strings.breadcrumbHome}</Link>
      </nav>
      <AddToList entry={entry} />
      {children}
    </article>
  )
}
