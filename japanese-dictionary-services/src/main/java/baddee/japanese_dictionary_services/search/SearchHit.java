package baddee.japanese_dictionary_services.search;

import baddee.japanese_dictionary_services.search.models.CandidateType;

/**
 * One result of the unified search. {@code result} is the full entry of that type:
 * {@code VocabEntryDetail}, {@code KanjiSummary}, {@code NameDetail} or {@code SentenceDetail}.
 */
public record SearchHit(CandidateType type, Object result) {
}
