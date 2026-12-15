package baddee.japanese_dictionary_services.parsing;

import java.util.List;

/**
 * One candidate reading of an inflected word (R6.2, D119).
 *
 * @param dictionaryForm the candidate dictionary form
 * @param chain the named steps, in the order they appear in the word (食べられなかった: potential,
 *        negative, past); empty when the input is returned unchanged
 * @param wordClass the class the candidate assumes; {@link WordClass#UNSPECIFIED} for the unchanged input
 */
public record Deinflection(String dictionaryForm, List<String> chain, WordClass wordClass) {
}
