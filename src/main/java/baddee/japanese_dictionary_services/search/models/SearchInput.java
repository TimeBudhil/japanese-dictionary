package baddee.japanese_dictionary_services.search.models;

import java.util.List;

import baddee.japanese_dictionary_services.parsing.InputType;

/**
 * The query as the modules should search it, and how it was read (R7.6).
 *
 * @param typed what the learner typed, as sent
 * @param inputType how the input was read
 * @param query the main text sent to each module: kana for romaji, the text without quotes for English
 * @param kind whether the query reads as English or as Japanese; it adjusts the type order
 * @param alternatives other kana spellings, tried only when {@code query} finds nothing (D120)
 * @param offerEnglish true when {@code auto} converted romaji, so English is offered as an alternative (D116)
 */
public record SearchInput(String typed, InputType inputType, String query, InputKind kind,
		List<String> alternatives, boolean offerEnglish) {
}
