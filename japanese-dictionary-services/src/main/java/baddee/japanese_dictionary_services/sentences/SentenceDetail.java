package baddee.japanese_dictionary_services.sentences;

/**
 * One sentence as returned by {@link SentencesApi}. The raw {@code index_words} are left out (D98).
 *
 * @param id the sentence id (Tatoeba)
 * @param japanese the Japanese text
 * @param english the English translation, or null if there is none
 */
public record SentenceDetail(long id, String japanese, String english) {
}
