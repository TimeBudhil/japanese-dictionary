package baddee.japanese_dictionary_services.normalization;

/**
 * A year in a Japanese era (R5.2).
 *
 * @param era the era name in kanji, such as 令和
 * @param year the year within the era, 1 for 元年
 */
public record EraYear(String era, int year) {

	/** The written form: 元年 for year 1, otherwise the number, such as 令和7年. */
	public String text() {
		return era + (year == 1 ? "元" : String.valueOf(year)) + "年";
	}

}
