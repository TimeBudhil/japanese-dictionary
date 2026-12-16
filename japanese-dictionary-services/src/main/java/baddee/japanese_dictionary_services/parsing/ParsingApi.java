package baddee.japanese_dictionary_services.parsing;

import java.util.List;

/**
 * The parsing module's public API (D37, R6.4). Other modules use only this interface and the
 * records next to it.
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

	/**
	 * {@link #splitSentence} with each word linked to the vocabulary: the {@code ent_seq} of the best exact
	 * match of its dictionary form and that form's stored furigana (R35.1, D172). Each distinct dictionary
	 * form is looked up once, in one batch call.
	 *
	 * @return the words in order; empty for a null, blank or punctuation-only text
	 */
	List<ParsedWord> parse(String text);

	/**
	 * Returns every candidate dictionary form of {@code text} with its deinflection chain and assumed
	 * word class, shortest chain first, at most 5 steps (R6.2, D119). The input itself comes first with
	 * an empty chain. Nothing is checked against the dictionary.
	 *
	 * @throws IllegalArgumentException if {@code text} is null or blank
	 */
	List<Deinflection> deinflect(String text);

}
