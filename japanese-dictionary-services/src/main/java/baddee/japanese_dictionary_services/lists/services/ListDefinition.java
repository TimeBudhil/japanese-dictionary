package baddee.japanese_dictionary_services.lists.services;

import java.util.List;

import baddee.japanese_dictionary_services.lists.ListKind;
import baddee.japanese_dictionary_services.lists.ListSummary;

/**
 * One premade list: its catalogue line and how its entries are found. Later list kinds (kanji,
 * field/dial, JLPT) add a {@link ListKind} and a case in {@code ListsService}.
 *
 * @param tags for a word list: the JMdict part-of-speech or misc codes a word must carry; empty
 *        means the common words
 */
record ListDefinition(String slug, String title, ListKind kind, List<String> tags) {

	ListSummary summary() {
		return new ListSummary(slug, title, kind);
	}

	static ListDefinition commonWords() {
		return new ListDefinition("common-words", "Common words", ListKind.WORDS, List.of());
	}

	static ListDefinition tagged(String slug, String title, String code) {
		return new ListDefinition(slug, title, ListKind.WORDS, List.of(code));
	}
}
