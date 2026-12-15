package baddee.japanese_dictionary_services.sentences;

import java.util.List;

/**
 * One sentence with its words, as returned by {@code GET /api/v1/sentences/{id}} (R4.5). Same fields as
 * {@link SentenceDetail} plus {@code segments}.
 *
 * @param segments the words in order; empty when the sentence has none
 */
public record SentenceWithSegments(long id, String japanese, String english, List<SentenceSegment> segments) {

	public SentenceWithSegments {
		segments = List.copyOf(segments);
	}
}
