import type { SearchType } from '../searchQuery'
import { strings } from '../strings'

export const typeOptions: { value: SearchType; label: string }[] = [
  { value: 'vocabulary', label: strings.typeVocabulary },
  { value: 'kanji', label: strings.typeKanji },
  { value: 'names', label: strings.typeNames },
  { value: 'sentences', label: strings.typeSentences },
]

/** The type toggle buttons, one per search type; the caller supplies the wrapping group (R44.1, R20.7). */
export function TypeChips({ types, onTypes }: { types: SearchType[]; onTypes: (types: SearchType[]) => void }) {
  return (
    <>
      {typeOptions.map(({ value, label }) => {
        const on = types.includes(value)
        return (
          <button
            key={value}
            className="btn chip"
            type="button"
            aria-pressed={on}
            onClick={() => onTypes(on ? types.filter((t) => t !== value) : [...types, value])}
          >
            {label}
          </button>
        )
      })}
    </>
  )
}
