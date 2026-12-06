package baddee.japanese_dictionary_services.normalization;

import java.util.List;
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

	/**
	 * Converts an era year such as 令和7年 or 平成元年 (Meiji to Reiwa, 元年 is year 1) to its
	 * Gregorian year (R5.2, D109).
	 *
	 * @return the year, or empty if the text is not an era year, the era is unknown or the year is
	 *         past the era's end (平成40年)
	 */
	Optional<Integer> eraYearToGregorian(String text);

	/**
	 * Converts a Gregorian year to its era years: one, or two in an era change year (1989 gives
	 * 昭和64年 then 平成元年, D123).
	 *
	 * @return the era years, oldest era first, or an empty list for a year before 1868
	 */
	List<EraYear> gregorianToEraYears(int year);

	/** Whether {@code text} is valid romaji, i.e. {@link #romajiToKana} would convert it. */
	default boolean isRomaji(String text) {
		return romajiToKana(text).isPresent();
	}

	/**
	 * Converts a kanji numeral to its value (D109): plain kanji (二千二十五), mixed digits and kanji
	 * (2万5千), 〇-style positional digits (二〇二五) or plain digits, up to 兆. Decimals, fractions
	 * and malformed numerals are rejected.
	 *
	 * @return the value, or empty if {@code text} is not a valid numeral
	 */
	Optional<Long> kanjiToNumber(String text);

	/**
	 * Converts a whole number written in ASCII digits to its standard positional kanji form
	 * (2025 gives 二千二十五), up to 9999兆 and below.
	 *
	 * @return the kanji numeral, or empty if {@code digits} is not a non-negative whole number in range
	 */
	Optional<String> numberToKanji(String digits);

}
