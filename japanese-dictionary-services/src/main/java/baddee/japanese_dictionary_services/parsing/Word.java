package baddee.japanese_dictionary_services.parsing;

/**
 * One word from sentence splitting (R6.3, D118).
 *
 * @param surface        the word as written in the sentence
 * @param dictionaryForm the dictionary form of the head word (the verb or adjective for a merged word)
 * @param reading        IPADIC's katakana reading, concatenated over a merged word's morphemes
 */
public record Word(String surface, String dictionaryForm, String reading) {
}
