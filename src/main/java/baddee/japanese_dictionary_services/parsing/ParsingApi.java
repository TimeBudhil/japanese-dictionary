package baddee.japanese_dictionary_services.parsing;

import java.util.List;

/**
 * The parsing module's public API (D37, R6.4). Other modules use only this interface and the
 * records next to it. Later tasks add deinflection and sentence splitting here.
 */
public interface ParsingApi {

	/**
	 * Reports input as English, romaji or Japanese (R6.1, D116). Any kana or kanji makes it
	 * Japanese; other ASCII in double quotes is English; other ASCII is romaji when it converts
	 * to kana, else English.
	 *
	 * @throws IllegalArgumentException if {@code text} is null or blank
	 */
	InputType detectInputType(String text);

	/**
	 * Splits a sentence into words with Kuromoji (R6.3, D118). Auxiliaries and て/で endings are
	 * merged into the verb or adjective before them; punctuation and whitespace are left out.
	 * The reading is IPADIC's katakana reading, as given.
	 *
	 * @return the words in order; empty for a null, blank or punctuation-only sentence
	 */
	List<Word> splitSentence(String sentence);

}
