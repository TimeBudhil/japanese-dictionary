package baddee.japanese_dictionary_services.parsing;

import java.util.List;

import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;

/**
 * One word of a text from {@link ParsingApi#parse}, linked to a vocab entry when one matches (R35.1, D172).
 *
 * @param surface the word as written
 * @param dictionaryForm the dictionary form of the word (D118)
 * @param reading IPADIC's katakana reading
 * @param entSeq the JMdict id of the best exact vocab match of the dictionary form, or null when none matches
 * @param furigana the stored furigana segments of the dictionary form, looked up not stored (D156);
 *                 empty when the word has no kanji, no matching entry or no stored furigana
 */
public record ParsedWord(String surface, String dictionaryForm, String reading, Long entSeq,
		List<FuriganaSegment> furigana) {

	public ParsedWord {
		furigana = List.copyOf(furigana);
	}
}
