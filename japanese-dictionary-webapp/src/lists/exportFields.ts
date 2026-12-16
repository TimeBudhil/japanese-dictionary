/**
 * The fields an export carries for each entry type, as the services' export endpoint names them
 * (R18.1, R18.2). This is the one place the choice lives: until the field picker (task 19) lets the
 * learner choose, every offered field is sent for every type. JLPT joins vocabulary once X6 lands.
 */
export const DEFAULT_EXPORT_FIELDS: Record<string, string[]> = {
  vocabulary: ['word', 'furigana', 'readings', 'meanings', 'pos', 'common'],
  kanji: ['character', 'on', 'kun', 'meanings', 'strokes', 'grade', 'joyo', 'strokeOrder'],
  name: ['writing', 'reading', 'nameType', 'translation'],
  sentence: ['japanese', 'furigana', 'english'],
}
