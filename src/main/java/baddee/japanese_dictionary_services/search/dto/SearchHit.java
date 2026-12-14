package baddee.japanese_dictionary_services.search.dto;

import baddee.japanese_dictionary_services.search.models.CandidateType;

/**
 * One result of the unified search. {@code result} is the full entry of that type:
 * {@code VocabEntryDetail}, {@code KanjiSummary} or {@code NameDetail}.
 */
public record SearchHit(CandidateType type, Object result) {
}
