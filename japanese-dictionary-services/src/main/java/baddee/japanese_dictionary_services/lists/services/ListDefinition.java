package baddee.japanese_dictionary_services.lists.services;

import java.util.List;

import baddee.japanese_dictionary_services.lists.ListKind;
import baddee.japanese_dictionary_services.lists.ListSummary;

/**
 * One premade list: its catalogue line and how its entries are found. Later list kinds (kanji,
 * field/dial, JLPT) add a {@link ListKind} and a case in {@code ListsService}.
 *
 * @param kanjiSource for a kanji list: which kanji it holds (null on a word list)
 * @param kanjiValue for a kanji list: the grade or level {@code kanjiSource} needs, else 0
 * @param jlptLevel for a JLPT word list: the level (1 to 5), else 0
 * @param tags for a word list: the JMdict part-of-speech or misc codes a word must carry; empty
 *        means the common words
 */
record ListDefinition(String slug, String title, ListKind kind, List<String> tags,
		KanjiListSource kanjiSource, int kanjiValue, int jlptLevel) {

	ListSummary summary() {
		return new ListSummary(slug, title, kind);
	}

	static ListDefinition commonWords() {
		return new ListDefinition("common-words", "Common words", ListKind.WORDS, List.of(), null, 0, 0);
	}

	static ListDefinition tagged(String slug, String title, String code) {
		return new ListDefinition(slug, title, ListKind.WORDS, List.of(code), null, 0, 0);
	}

	/** A word list of the words at this JLPT level (1 = N1 ... 5 = N5), read from Postgres. */
	static ListDefinition jlpt(int level) {
		return new ListDefinition("jlpt-n" + level, "JLPT N" + level + " words", ListKind.WORDS, List.of(), null, 0, level);
	}

	static ListDefinition kanji(String slug, String title, KanjiListSource source, int value) {
		return new ListDefinition(slug, title, ListKind.KANJI, List.of(), source, value, 0);
	}
}
