import { useEffect, useReducer, useRef, useState } from 'react'
import { getRadicals, searchByRadicals, type KanjiSummary, type RadicalGroup } from '../api'

type Search = { selected: string[]; strokes: number | null; page: number; results: KanjiSummary[]; totalPages: number }

type Action =
  | { type: 'toggle'; radical: string }
  | { type: 'toggleStrokes'; strokes: number }
  | { type: 'nextPage' }
  | { type: 'loaded'; page: number; results: KanjiSummary[]; totalPages: number }

const INITIAL: Search = { selected: [], strokes: null, page: 0, results: [], totalPages: 0 }

function reduce(state: Search, action: Action): Search {
  switch (action.type) {
    case 'toggle': {
      const selected = state.selected.includes(action.radical)
        ? state.selected.filter((r) => r !== action.radical)
        : [...state.selected, action.radical]
      return { ...state, selected, strokes: null, page: 0, results: [] }
    }
    case 'toggleStrokes':
      return { ...state, strokes: state.strokes === action.strokes ? null : action.strokes, page: 0, results: [] }
    case 'nextPage':
      return { ...state, page: state.page + 1 }
    case 'loaded':
      return {
        ...state,
        results: action.page === 0 ? action.results : [...state.results, ...action.results],
        totalPages: action.totalPages,
      }
  }
}

/**
 * Radical picker state (R21.1): the selection with its stroke filter, page and results as one
 * reducer, and the two fetches that follow it.
 */
export function useRadicalSearch() {
  const [search, dispatch] = useReducer(reduce, INITIAL)
  const [groups, setGroups] = useState<RadicalGroup[]>([])
  const [failed, setFailed] = useState(false)
  const loaded = useRef(false)
  const { selected, strokes, page } = search

  // Each selection change refetches the radicals with selected= to grey out dead ends (R39.3, D191).
  // A failed refetch greys nothing; only a failed first load shows the error.
  useEffect(() => {
    let current = true
    getRadicals(selected).then(
      (g) => {
        if (!current) return
        loaded.current = true
        setGroups(g)
      },
      () => {
        if (!current) return
        if (!loaded.current) setFailed(true)
        setGroups((prev) => prev.map((grp) => ({ ...grp, radicals: grp.radicals.map((r) => ({ ...r, available: true })) })))
      },
    )
    return () => {
      current = false
    }
  }, [selected])

  useEffect(() => {
    if (selected.length === 0) return
    let current = true
    searchByRadicals(selected, { page, size: 100, strokes }).then(
      (r) => {
        if (current) dispatch({ type: 'loaded', page, results: r.content, totalPages: r.totalPages })
      },
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [selected, strokes, page])

  return {
    ...search,
    groups,
    failed,
    toggle: (radical: string) => dispatch({ type: 'toggle', radical }),
    toggleStrokes: (n: number) => dispatch({ type: 'toggleStrokes', strokes: n }),
    nextPage: () => dispatch({ type: 'nextPage' }),
  }
}
