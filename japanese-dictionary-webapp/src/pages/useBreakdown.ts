import { useEffect, useState } from 'react'
import { parseText, type ParsedWord } from '../api'

/** A parse slower than this is dropped, so the row stays hidden (D174). */
const PARSE_TIMEOUT_MS = 3000

/**
 * The words of a Japanese query, or null while there is no query, the parse is pending, failed or
 * slow, or the text is one word (R35.2). A failed parse never touches the results (D174).
 */
export function useBreakdown(query: string): ParsedWord[] | null {
  const [parsed, setParsed] = useState<{ query: string; words: ParsedWord[] } | null>(null)
  useEffect(() => {
    if (!query) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), PARSE_TIMEOUT_MS)
    parseText(query, controller.signal)
      .then((words) => setParsed({ query, words }))
      .catch(() => undefined)
      .finally(() => clearTimeout(timer))
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [query])
  return query && parsed?.query === query && parsed.words.length >= 2 ? parsed.words : null
}
