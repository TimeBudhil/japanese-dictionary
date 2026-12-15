import { useState, type FormEvent } from 'react'
import { search } from '../api'
import { strings } from '../strings'

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setMessage(strings.searching)
    try {
      const result = await search(query)
      setMessage(strings.resultCount(result.page.totalElements))
    } catch {
      setMessage(strings.error)
    }
  }

  return (
    <form onSubmit={onSubmit} role="search">
      <label htmlFor="q">{strings.searchLabel}</label>
      <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <button type="submit">{strings.searchButton}</button>
      <p role="status">{message}</p>
    </form>
  )
}
