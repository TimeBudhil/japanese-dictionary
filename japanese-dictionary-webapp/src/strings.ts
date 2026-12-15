/** Every UI string lives here (N4.5). The lint rule rejects UI literals elsewhere. */
export const strings = {
  appTitle: 'Japanese Dictionary',
  searchLabel: 'Search the dictionary',
  searchButton: 'Search',
  searching: 'Searching…',
  resultCount: (n: number) => `${n} result${n === 1 ? '' : 's'}`,
  error: 'Something went wrong. Please try again.',
  notFound: 'Page not found',
<<<<<<< HEAD
  groupVocabulary: 'Vocabulary',
  groupKanji: 'Kanji',
  groupNames: 'Names',
  noResults: 'No results found.',
  searchedAs: (form: string, chain: string[], normalized: string) =>
    `searched ${form}${chain.length ? ` (${chain.join(' + ')})` : ''} from ${normalized}`,
  noResultsHint: 'Try another type (vocabulary, kanji, names) or another spelling.',
  previousPage: 'Previous',
  nextPage: 'Next',
  pageOf: (n: number, total: number) => `Page ${n} of ${total}`,
=======
  nameWritings: 'Writings',
  nameReadings: 'Readings',
  nameTypes: 'Name types',
  nameTranslations: 'Translations',
  loading: 'Loading…',
>>>>>>> phase/17-sentences-lists-furigana-web-app
}
