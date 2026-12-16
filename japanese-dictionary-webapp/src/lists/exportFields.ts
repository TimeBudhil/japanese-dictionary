/**
 * The fields an export offers for each entry type, as the services' export endpoint names them
 * (R18.1, R18.2), and the learner's remembered choice of which go on the front and which on the back
 * of a card (kept on the device in localStorage). JLPT joins vocabulary once X6 lands.
 */
export const OFFERED_FIELDS: Record<string, string[]> = {
  vocabulary: ['word', 'furigana', 'readings', 'meanings', 'pos', 'common'],
  kanji: ['character', 'on', 'kun', 'meanings', 'strokes', 'grade', 'joyo', 'strokeOrder'],
  name: ['writing', 'reading', 'nameType', 'translation'],
  sentence: ['japanese', 'furigana', 'english'],
}

export type Side = 'front' | 'back' | 'off'
/** Per entry type, per field: where it goes. A CSV or TSV carries front and back fields; Anki uses the sides. */
export type FieldChoice = Record<string, Record<string, Side>>

const KEY = 'exportFields'

/** Every offered field is on: the first one on the front, the rest on the back. */
export function defaultChoice(): FieldChoice {
  const choice: FieldChoice = {}
  for (const [type, fields] of Object.entries(OFFERED_FIELDS)) {
    choice[type] = Object.fromEntries(fields.map((f, i) => [f, i === 0 ? 'front' : 'back'] as [string, Side]))
  }
  return choice
}

/** The remembered choice; anything missing or unreadable falls back to the default for that field. */
export function loadChoice(): FieldChoice {
  const choice = defaultChoice()
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (typeof saved !== 'object' || saved === null) return choice
    for (const [type, fields] of Object.entries(OFFERED_FIELDS)) {
      const mine = (saved as Record<string, Record<string, unknown>>)[type]
      if (typeof mine !== 'object' || mine === null) continue
      for (const f of fields) {
        const side = mine[f]
        if (side === 'front' || side === 'back' || side === 'off') choice[type][f] = side
      }
    }
  } catch {
    // unreadable storage: use the defaults
  }
  return choice
}

export function saveChoice(choice: FieldChoice): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice))
  } catch {
    // storage unavailable: the choice lasts for this visit only
  }
}

/** The fields to send per type: front fields then back fields, each in offered order. */
export function chosenFields(choice: FieldChoice, types: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const type of types) {
    const offered = OFFERED_FIELDS[type] ?? []
    const side = (s: Side) => offered.filter((f) => choice[type]?.[f] === s)
    out[type] = [...side('front'), ...side('back')]
  }
  return out
}

/** The chosen fields per type that go on the back of an Anki card; the rest of `chosenFields` go on the front. */
export function backFields(choice: FieldChoice, types: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const type of types) out[type] = (OFFERED_FIELDS[type] ?? []).filter((f) => choice[type]?.[f] === 'back')
  return out
}
