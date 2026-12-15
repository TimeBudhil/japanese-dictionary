package baddee.japanese_dictionary_services.lists;

/** What a list's entries are, so a client knows their shape. A new kind of list adds a value. */
public enum ListKind {

	/** Entries are vocabulary search hits ({@code VocabCandidate} shape, D160). */
	WORDS,

	/** Entries are kanji ({@code KanjiSummary} shape, D160). */
	KANJI
}
