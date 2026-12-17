import type { Lang, SearchType } from '../searchQuery'
import { strings } from '../strings'
import { TypeChips } from './TypeChips'
import './SearchFilters.css'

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

/** Type chips and an Auto | Japanese | English segmented control beside the search box (R20.7, R38.8, D214). */
export function SearchFilters({ types, onTypes, lang, onLang }: Props) {
  return (
    <div className="search-filters">
      <div className="filter-group" role="group" aria-labelledby="types-label">
        <span id="types-label" className="filter-label">{strings.typesLegend}</span>
        <div className="filter-row">
          <TypeChips types={types} onTypes={onTypes} />
        </div>
      </div>
      <div className="filter-group" role="radiogroup" aria-labelledby="lang-label">
        <span id="lang-label" className="filter-label">{strings.langLegend}</span>
        <div className="segmented">
          {langOptions.map(({ value, label }) => (
            <label key={value}>
              <input className="visually-hidden" type="radio" name="lang" checked={lang === value} onChange={() => onLang(value)} />
              {label}
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
