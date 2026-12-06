package baddee.japanese_dictionary_services.normalization.services;

import java.util.List;

/** Our own era table (D104, D109): Meiji to Reiwa, by the Gregorian year each era starts in. */
final class EraTable {

	record Era(String name, int startYear) {
	}

	/** Oldest first; an era ends in the year the next one starts (both count for that year, D123). */
	static final List<Era> ERAS = List.of(
			new Era("明治", 1868),
			new Era("大正", 1912),
			new Era("昭和", 1926),
			new Era("平成", 1989),
			new Era("令和", 2019));

	private EraTable() {
	}

}
