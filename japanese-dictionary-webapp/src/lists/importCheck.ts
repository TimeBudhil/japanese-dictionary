import { strings } from '../strings'

/** Imports take files up to 50 MB or 50,000 rows (R19.3, D168). */
export const MAX_IMPORT_BYTES = 50 * 1024 * 1024
export const MAX_IMPORT_ROWS = 50_000

const FORMATS = /\.(csv|tsv|apkg)$/i

/** The reason a file cannot be imported, or null when it passes; checked before any request is made (R19.3). */
export function importFileProblem(file: { name: string; size: number }): string | null {
  if (file.size > MAX_IMPORT_BYTES) return strings.importTooBig
  if (!FORMATS.test(file.name)) return strings.importWrongFormat
  return null
}
