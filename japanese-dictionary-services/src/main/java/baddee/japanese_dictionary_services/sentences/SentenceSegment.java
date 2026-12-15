package baddee.japanese_dictionary_services.sentences;

/**
 * One word of a sentence from sentence splitting (R4.5, D118), linked to a vocab entry when one matches.
 *
 * @param surface the word as written in the sentence
 * @param dictionaryForm the dictionary form of the word
 * @param reading IPADIC's katakana reading
 * @param entSeq the JMdict id of the vocab entry whose writing or reading equals the dictionary form,
 *               or null when no entry matches (particles, names the dictionary lacks)
 */
public record SentenceSegment(String surface, String dictionaryForm, String reading, Long entSeq) {
}
