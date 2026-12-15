package baddee.japanese_dictionary_services.sentences.integration;

import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.Document;

/**
 * Read-only handle on the updater's {@code example-sentence} index (D2). Only the id is read; the
 * text comes from Postgres. {@code createIndex = false}: the index belongs to the updater.
 */
@Document(indexName = SentenceDocument.INDEX, createIndex = false)
public class SentenceDocument {

	public static final String INDEX = "example-sentence";

	/** Field names, as written by the updater (X12). */
	static final String HEADWORDS = "headwords";
	static final String EXAMPLE_FOR = "exampleFor";
	static final String JAPANESE = "japanese";
	static final String ENGLISH = "english";
	/** Analyzed multi-fields: kuromoji + ICU Japanese, stemmed English (D158). */
	static final String JAPANESE_TOKENIZED = "japanese.tokenized";
	static final String ENGLISH_TOKENIZED = "english.tokenized";
	/** Keyword sub-field of the dynamically mapped {@code id}; used to sort by id. */
	static final String ID_KEYWORD = "id.keyword";

	@Id
	private String id;

	public String getId() {
		return id;
	}
}
