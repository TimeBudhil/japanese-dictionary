package baddee.japanese_dictionary_services.search.services;

import java.util.Comparator;

import baddee.japanese_dictionary_services.search.models.Candidate;
import baddee.japanese_dictionary_services.search.models.CandidateType;
import baddee.japanese_dictionary_services.search.models.InputKind;

/**
 * Deterministic order for candidates of all types: match tier, then common flag, then frequency rank
 * (missing last), then type order for the input, then type and id as a final tiebreak (R7.3, D17, D34).
 */
class RankingComparator implements Comparator<Candidate> {

	private final Comparator<Candidate> delegate;

	RankingComparator(InputKind inputKind, String query) {
		boolean kanjiFirst = inputKind == InputKind.JAPANESE && isSingleKanji(query);
		this.delegate = Comparator
				.comparing(Candidate::tier)
				.thenComparing(Candidate::common, Comparator.reverseOrder())
				.thenComparing(Candidate::frequencyRank, Comparator.nullsLast(Comparator.naturalOrder()))
				.thenComparingInt(c -> typeRank(c.type(), kanjiFirst))
				.thenComparing(Candidate::type)
				.thenComparing(Candidate::id);
	}

	@Override
	public int compare(Candidate a, Candidate b) {
		return delegate.compare(a, b);
	}

	private static int typeRank(CandidateType type, boolean kanjiFirst) {
		return switch (type) {
			case VOCABULARY -> kanjiFirst ? 1 : 0;
			case KANJI -> kanjiFirst ? 0 : 1;
			case NAMES -> 2;
			case SENTENCES -> 3;
		};
	}

	private static boolean isSingleKanji(String query) {
		return query != null && query.codePointCount(0, query.length()) == 1
				&& Character.UnicodeScript.of(query.codePointAt(0)) == Character.UnicodeScript.HAN;
	}
}
