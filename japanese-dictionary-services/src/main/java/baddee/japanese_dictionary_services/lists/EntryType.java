package baddee.japanese_dictionary_services.lists;

import com.fasterxml.jackson.annotation.JsonValue;

/** The four kinds of list entry, named as the front-end stores them (R17.2). */
public enum EntryType {
	VOCABULARY("vocabulary"), KANJI("kanji"), NAME("name"), SENTENCE("sentence");

	private final String json;

	EntryType(String json) {
		this.json = json;
	}

	@JsonValue
	public String json() {
		return json;
	}
}
