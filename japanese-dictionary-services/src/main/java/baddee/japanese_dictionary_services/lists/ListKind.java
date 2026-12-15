package baddee.japanese_dictionary_services.lists;

/** What a list's entries are, so a client knows their shape. Later list kinds (kanji) add a value. */
public enum ListKind {

	/** Entries are vocabulary search hits ({@code VocabCandidate} shape, D160). */
	WORDS
}
