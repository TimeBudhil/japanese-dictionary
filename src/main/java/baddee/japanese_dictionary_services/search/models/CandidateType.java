package baddee.japanese_dictionary_services.search.models;

import java.util.Locale;

import com.fasterxml.jackson.annotation.JsonValue;

/** The dictionary type a candidate came from. */
public enum CandidateType {
	VOCABULARY, KANJI, NAMES;

	/** Lower case in JSON: {@code vocabulary}, {@code kanji}, {@code names}. */
	@JsonValue
	public String json() {
		return name().toLowerCase(Locale.ROOT);
	}
}
