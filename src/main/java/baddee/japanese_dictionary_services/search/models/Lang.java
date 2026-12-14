package baddee.japanese_dictionary_services.search.models;

import java.util.Locale;
import java.util.Optional;

/** The {@code lang} parameter of search (R7.7, D116). */
public enum Lang {
	AUTO, JA, EN;

	public static Optional<Lang> parse(String value) {
		try {
			return Optional.of(valueOf(value.strip().toUpperCase(Locale.ROOT)));
		}
		catch (IllegalArgumentException e) {
			return Optional.empty();
		}
	}
}
