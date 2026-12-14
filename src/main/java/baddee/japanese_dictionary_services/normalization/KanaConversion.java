package baddee.japanese_dictionary_services.normalization;

import java.util.List;

/**
 * A romaji-to-kana result (D120). {@code search} tries {@code alternatives} only when
 * {@code kana} finds nothing.
 *
 * @param kana the main hiragana spelling
 * @param alternatives other hiragana spellings of the same romaji (zu: づ, ji: ぢ, long o: う or お),
 *        never containing {@code kana}; empty if there are none
 */
public record KanaConversion(String kana, List<String> alternatives) {
}
