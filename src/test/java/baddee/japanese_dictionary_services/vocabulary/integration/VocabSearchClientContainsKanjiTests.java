package baddee.japanese_dictionary_services.vocabulary.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

/** Plain unit tests of the words-using-a-kanji query (R1.5); no Elasticsearch needed. */
class VocabSearchClientContainsKanjiTests {

	@Test
	void matchesTheKanjiAnywhereInAKanjiWriting() {
		var wildcard = VocabSearchClient.containsKanjiQuery("猫").wildcard();
		assertEquals("kanji", wildcard.field());
		assertEquals("*猫*", wildcard.value());
	}

	@Test
	void wildcardCharactersInTheInputAreEscaped() {
		assertEquals("*\\**", VocabSearchClient.containsKanjiQuery("*").wildcard().value());
		assertEquals("*\\?*", VocabSearchClient.containsKanjiQuery("?").wildcard().value());
		assertEquals("*\\\\*", VocabSearchClient.containsKanjiQuery("\\").wildcard().value());
	}
}
