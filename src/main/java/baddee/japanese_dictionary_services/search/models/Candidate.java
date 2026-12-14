package baddee.japanese_dictionary_services.search.models;

/**
 * One search hit from any type, reduced to what ranking needs.
 *
 * @param common true for a common word, or for a kanji that has a frequency rank
 * @param frequencyRank lower is more frequent; null when the entry has no rank
 */
public record Candidate(CandidateType type, String id, MatchTier tier, boolean common, Integer frequencyRank) {
}
