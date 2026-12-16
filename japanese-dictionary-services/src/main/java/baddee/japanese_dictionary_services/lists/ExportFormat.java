package baddee.japanese_dictionary_services.lists;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * An export format: comma- or tab-separated text, both UTF-8 with a BOM (R18.2), or an Anki deck
 * package (R18.1, whose delimiter is unused).
 */
public enum ExportFormat {
	CSV("csv", ',', "text/csv"), TSV("tsv", '\t', "text/tab-separated-values"),
	APKG("apkg", '\t', "application/apkg");

	private final String json;
	private final char delimiter;
	private final String mediaType;

	ExportFormat(String json, char delimiter, String mediaType) {
		this.json = json;
		this.delimiter = delimiter;
		this.mediaType = mediaType;
	}

	@JsonValue
	public String json() {
		return json;
	}

	public char delimiter() {
		return delimiter;
	}

	public String mediaType() {
		return mediaType;
	}

	/** The file extension, without a dot. */
	public String extension() {
		return json;
	}
}
