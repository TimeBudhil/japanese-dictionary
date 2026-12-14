package baddee.japanese_dictionary_services.search.dto;

import java.util.List;

/**
 * How the input was read (R7.6): the input type, the normalized form, the deinflection candidates
 * tried and the kana alternatives tried.
 *
 * @param typed what the learner typed
 * @param inputType {@code english}, {@code romaji} or {@code japanese}
 * @param normalized the text that was searched (kana for romaji)
 * @param alternativesTried alternative kana spellings searched because the main one found nothing
 * @param englishAlternative the typed text to search as English when {@code auto} converted it, else null
 * @param deinflected every deinflection candidate tried, shortest chain first
 */
public record InputReport(String typed, String inputType, String normalized, List<String> alternativesTried,
		String englishAlternative, List<Tried> deinflected) {

	/**
	 * One deinflection candidate.
	 *
	 * @param form the candidate dictionary form
	 * @param chain the steps undone, in word order
	 * @param wordClass the JMdict part-of-speech code the candidate assumes
	 * @param matches headwords of the vocabulary entries that exist with that word class; empty when none
	 */
	public record Tried(String form, List<String> chain, String wordClass, List<String> matches) {
	}
}
