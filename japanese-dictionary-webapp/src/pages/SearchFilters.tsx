import type { Lang, SearchType } from '../searchQuery'
import { strings } from '../strings'

export const typeOptions: { value: SearchType; label: string }[] = [
  { value: 'vocabulary', label: strings.typeVocabulary },
  { value: 'kanji', label: strings.typeKanji },
  { value: 'names', label: strings.typeNames },
  { value: 'sentences', label: strings.typeSentences },
]

const langOptions: { value: Lang; label: string }[] = [
  { value: 'auto', label: strings.langAuto },
  { value: 'ja', label: strings.langJapanese },
  { value: 'en', label: strings.langEnglish },
]

interface Props {
  types: SearchType[]
  onTypes: (types: SearchType[]) => void
  lang: Lang
  onLang: (lang: Lang) => void
}

/** Type selector and Auto | Japanese | English toggle beside the search box (R20.7). */
export function SearchFilters({ types, onTypes, lang, onLang }: Props) {
  return (
    <div>
      <fieldset>
        <legend>{strings.typesLegend}</legend>
        {typeOptions.map(({ value, label }) => (
          <label key={value}>
            <input
              type="checkbox"
              checked={types.includes(value)}
              onChange={(e) => onTypes(e.target.checked ? [...types, value] : types.filter((t) => t !== value))}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>{strings.langLegend}</legend>
        {langOptions.map(({ value, label }) => (
          <label key={value}>
            <input type="radio" name="lang" checked={lang === value} onChange={() => onLang(value)} />
            {label}
          </label>
        ))}
      </fieldset>
    </div>
  )
}
