/** Every UI string lives here (N4.5). The lint rule rejects UI literals elsewhere. */
export const strings = {
  appTitle: 'Japanese Dictionary',
  searchLabel: 'Search the dictionary',
  searchButton: 'Search',
  searching: 'Searching…',
  resultCount: (n: number) => `${n} result${n === 1 ? '' : 's'}`,
  error: 'Something went wrong. Please try again.',
  notFound: 'Page not found',
  sentenceNotFound: 'Sentence not found',
  sentenceLoading: 'Loading sentence…',
  sentenceWords: 'Words',
  nameWritings: 'Writings',
  nameReadings: 'Readings',
  nameTypes: 'Name types',
  nameTranslations: 'Translations',
  loading: 'Loading…',
  listSeparator: '; ',
}
