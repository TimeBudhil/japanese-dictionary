package baddee.japanese_dictionary_services.kanji;

/**
 * A kanji that matched a text query, for {@code search} to rank with other types (D17).
 *
 * @param kanji the kanji
 * @param exact true when the meaning, a reading or a character of the query matched in full;
 *        false when only the start of a meaning or reading matched
 */
public record KanjiCandidate(KanjiSummary kanji, boolean exact) {
}
