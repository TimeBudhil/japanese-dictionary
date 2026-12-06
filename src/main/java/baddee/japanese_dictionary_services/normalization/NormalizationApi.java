package baddee.japanese_dictionary_services.normalization;

import java.util.Optional;

/**
 * The normalization module's public API (D37, R5.4). Other modules ({@code search},
 * {@code parsing}) use only this interface and the records next to it. Later tasks add era
 * year and kanji numeral methods here.
 */
public interface NormalizationApi {

	/**
	 * Converts romaji (Hepburn or wāpuro, any letter case, macrons, {@code n'}, doubled
	 * consonants) to hiragana (D120, D122).
	 *
	 * @return the main spelling plus kana alternatives, or empty if {@code text} is not valid
	 *         romaji (never a partial conversion)
	 */
	Optional<KanaConversion> romajiToKana(String text);

	/** Whether {@code text} is valid romaji, i.e. {@link #romajiToKana} would convert it. */
	default boolean isRomaji(String text) {
		return romajiToKana(text).isPresent();
	}

}
