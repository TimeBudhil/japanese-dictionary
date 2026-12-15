/** Every UI string lives here (N4.5). The lint rule rejects UI literals elsewhere. */
export const strings = {
  appTitle: 'Japanese Dictionary',
  searchLabel: 'Search the dictionary',
  searchButton: 'Search',
  searching: 'Searching…',
  resultCount: (n: number) => `${n} result${n === 1 ? '' : 's'}`,
  error: 'Something went wrong. Please try again.',
  notFound: 'Page not found',
  loading: 'Loading…',
  onyomi: 'On readings:',
  kunyomi: 'Kun readings:',
  noStrokeData: 'No stroke order data for this kanji.',
  commonWords: 'Common words that use this kanji',
  strokeOrderLabel: (c: string) => `Stroke order of ${c}`,
  backToSearch: 'Back to search',
}
