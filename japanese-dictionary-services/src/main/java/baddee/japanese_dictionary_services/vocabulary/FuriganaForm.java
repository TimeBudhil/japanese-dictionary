package baddee.japanese_dictionary_services.vocabulary;

import java.util.List;

/**
 * The furigana of one (writing, reading) pair of an entry, as ordered segments (R9.1, D156).
 *
 * @param writing the written form, e.g. {@code 食べる}; for a kana-only word, its reading
 * @param reading the kana reading it is read as
 */
public record FuriganaForm(String writing, String reading, List<FuriganaSegment> segments) {

	public FuriganaForm {
		segments = List.copyOf(segments);
	}
}
