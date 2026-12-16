package baddee.japanese_dictionary_services.lists;

import com.fasterxml.jackson.annotation.JsonValue;

/** A text export format (R18.2): comma- or tab-separated, both UTF-8 with a BOM. */
public enum ExportFormat {
	CSV("csv", ',', "text/csv"), TSV("tsv", '\t', "text/tab-separated-values");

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
