package baddee.japanese_dictionary_services.search;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.in;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/** Checks R7.1, R7.2, R7.4, R7.6 and R7.7 over HTTP at {@code GET /api/v1/search} against the seed data (D99). */
class SearchModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/search";

	@Test
	void typesKanjiReturnsOnlyKanji() throws Exception {
		mockMvc.perform(get(BASE).param("q", "猫").param("types", "kanji"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].type").value("kanji"))
				.andExpect(jsonPath("$.content[0].result.character").value("猫"))
				.andExpect(jsonPath("$.content[*].type", everyItem(is("kanji"))));
	}

	@Test
	void noTypesReturnsOnlyVocabularyAndKanji() throws Exception {
		mockMvc.perform(get(BASE).param("q", "田中"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].type", everyItem(in(Set.of("vocabulary", "kanji")))))
				.andExpect(jsonPath("$.content[*].type", not(hasItem("names"))));
	}

	@Test
	void typesNamesReturnsNames() throws Exception {
		mockMvc.perform(get(BASE).param("q", "田中").param("types", "names"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].type").value("names"))
				.andExpect(jsonPath("$.content[0].result.kanji", hasItem("田中")));
	}

	@Test
	void unknownTypeIs400() throws Exception {
		mockMvc.perform(get(BASE).param("q", "猫").param("types", "foo"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
		mockMvc.perform(get(BASE).param("q", "猫").param("types", "kanji,foo"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void vocabularyAndKanjiAreMixedInOneRankedList() throws Exception {
		// 猫 matches exactly as a word and as a kanji; the prefix match 猫タワー comes after both.
		mockMvc.perform(get(BASE).param("q", "猫").param("types", "vocabulary,kanji"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0:2].type", containsInAnyOrder("vocabulary", "kanji")))
				.andExpect(jsonPath("$.content[2].type").value("vocabulary"))
				.andExpect(jsonPath("$.content[2].result.kanji[0]").value("猫タワー"));
	}

	@Test
	void pagesSliceTheRankedListAcrossTypes() throws Exception {
		mockMvc.perform(get(BASE).param("q", "猫").param("types", "vocabulary,kanji")
				.param("page", "1").param("size", "2"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.content[0].result.kanji[0]").value("猫タワー"))
				.andExpect(jsonPath("$.page.number").value(1));
	}

	@Test
	void retiredWordIsNotReturnedByItsHeadword() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into vocab_entry (ent_seq, common, retired_at) values (9999002, true, now())"
					+ " on conflict do nothing");
			st.execute("insert into reading (kanji, text, ent_seq) select true, '廃語', 9999002"
					+ " where not exists (select 1 from reading where ent_seq = 9999002)");
		}
		mockMvc.perform(get(BASE).param("q", "廃語").param("types", "vocabulary,names"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", empty()));
	}

	@Test
	void retiredKanjiIsNotReturnedByItsCharacter() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.executeUpdate("""
					insert into kanji (character, codepoint, onyomi, kunyomi, nanori, meanings, frequency, retired_at)
					values ('猯', '732f', '{}', '{}', '{}', array['badger']::text[], 1, now())
					on conflict do nothing""");
			try {
				mockMvc.perform(get(BASE).param("q", "猯").param("types", "kanji"))
						.andExpect(status().isOk())
						.andExpect(jsonPath("$.content", empty()));
			}
			finally {
				st.executeUpdate("delete from kanji where character = '猯'");
			}
		}
	}

	@Test
	void inflectedRomajiFindsTheDictionaryWordFirst() throws Exception {
		mockMvc.perform(get(BASE).param("q", "tabenakatta"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].type").value("vocabulary"))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1358280));
	}

	@Test
	void inputReportSaysRomajiThenKanaThenDictionaryFormWithChain() throws Exception {
		mockMvc.perform(get(BASE).param("q", "tabenakatta"))
				.andExpect(jsonPath("$.input.inputType").value("romaji"))
				.andExpect(jsonPath("$.input.normalized").value("たべなかった"))
				.andExpect(jsonPath("$.input.deinflected[?(@.form=='たべる')].matches", contains(contains("食べる"))))
				.andExpect(jsonPath("$.input.deinflected[?(@.form=='たべる')].chain",
						contains(contains("negative", "past"))));
	}

	@Test
	void inputReportIsReturnedWithAnEmptyPageWhenNothingIsFound() throws Exception {
		// not tabenakattaa: kuromoji tokens now find 食べる from the conjugated form (R1.4)
		mockMvc.perform(get(BASE).param("q", "mumumumu"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", empty()))
				.andExpect(jsonPath("$.page.totalElements").value(0))
				.andExpect(jsonPath("$.input.inputType").value("romaji"))
				.andExpect(jsonPath("$.input.normalized").value("むむむむ"));
	}

	@Test
	void romajiIsSearchedAsKanaAndEnglishIsOffered() throws Exception {
		mockMvc.perform(get(BASE).param("q", "tabenakatta"))
				.andExpect(jsonPath("$.input.englishAlternative").value("tabenakatta"));
		mockMvc.perform(get(BASE).param("q", "neko").param("types", "vocabulary"))
				.andExpect(jsonPath("$.input.normalized").value("ねこ"))
				.andExpect(jsonPath("$.input.englishAlternative").value("neko"))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1467640));
	}

	@Test
	void quotedOrEnglishLangSearchesEnglishWithoutConverting() throws Exception {
		mockMvc.perform(get(BASE).param("q", "\"cat\"").param("types", "vocabulary"))
				.andExpect(jsonPath("$.input.inputType").value("english"))
				.andExpect(jsonPath("$.input.normalized").value("cat"))
				.andExpect(jsonPath("$.input.englishAlternative").value(nullValue()))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1467640));
		mockMvc.perform(get(BASE).param("q", "taberu").param("lang", "en").param("types", "vocabulary"))
				.andExpect(jsonPath("$.input.inputType").value("english"))
				.andExpect(jsonPath("$.input.normalized").value("taberu"))
				.andExpect(jsonPath("$.content", empty()));
	}

	@Test
	void unsupportedLangIs400() throws Exception {
		mockMvc.perform(get(BASE).param("q", "sake").param("lang", "fr"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void langJaAlwaysConvertsRomaji() throws Exception {
		// ja converts romaji; quotes still force English
		mockMvc.perform(get(BASE).param("q", "neko").param("lang", "ja").param("types", "vocabulary"))
				.andExpect(jsonPath("$.input.inputType").value("romaji"))
				.andExpect(jsonPath("$.input.normalized").value("ねこ"))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1467640));
		mockMvc.perform(get(BASE).param("q", "\"neko\"").param("lang", "ja"))
				.andExpect(jsonPath("$.input.inputType").value("english"));
	}

	@Test
	void alternativeKanaSpellingIsTriedOnlyWhenTheMainOneFindsNothing() throws Exception {
		// gakkoo: main がっこお finds nothing, alternative がっこう finds 学校
		mockMvc.perform(get(BASE).param("q", "gakkoo").param("types", "vocabulary"))
				.andExpect(jsonPath("$.input.normalized").value("がっこお"))
				.andExpect(jsonPath("$.input.alternativesTried", contains("がっこう")))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1206730));
		// gakkou: the main spelling finds 学校, so no alternative is tried
		mockMvc.perform(get(BASE).param("q", "gakkou").param("types", "vocabulary"))
				.andExpect(jsonPath("$.input.alternativesTried", empty()))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1206730));
	}

	@Test
	void deinflectionCandidateWithAnotherWordClassAddsNothing() throws Exception {
		// たべった deinflects to たべる as a godan-ru verb; 食べる is ichidan, so it must not match
		mockMvc.perform(get(BASE).param("q", "tabetta").param("types", "vocabulary"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", empty()))
				.andExpect(jsonPath("$.input.deinflected[?(@.form=='たべる')].matches", contains(empty())));
	}

	@Test
	void deinflectionCandidateNotInVocabularyAddsNothing() throws Exception {
		mockMvc.perform(get(BASE).param("q", "mumumumu").param("types", "vocabulary"))
				.andExpect(jsonPath("$.content", empty()));
	}

	@Test
	void badParametersAre400() throws Exception {
		mockMvc.perform(get(BASE).param("q", "a".repeat(101))).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", "猫").param("size", "0")).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", "猫").param("size", "101")).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", "猫").param("page", "-1")).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", "猫").param("page", "600").param("size", "20"))
				.andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", " ")).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE)).andExpect(status().isBadRequest());
	}

	@Test
	void tagsSlangReturnsOnlyWordsTaggedSlang() throws Exception {
		mockMvc.perform(get(BASE).param("q", "猫").param("tags", "sl"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.content[0].type").value("vocabulary"))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1467640));
	}

	@Test
	void unknownTagIs400() throws Exception {
		mockMvc.perform(get(BASE).param("q", "猫").param("tags", "notatag"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void tagsWithNoTypesSearchVocabularyOnly() throws Exception {
		// Without tags 猫 also returns the kanji; with tags only words come back (D126).
		mockMvc.perform(get(BASE).param("q", "猫").param("tags", "sl"))
				.andExpect(jsonPath("$.content[*].type", everyItem(is("vocabulary"))));
	}

	@Test
	void explicitNonVocabularyTypeWithTagsIs400() throws Exception {
		mockMvc.perform(get(BASE).param("q", "猫").param("tags", "sl").param("types", "kanji"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
		mockMvc.perform(get(BASE).param("q", "猫").param("tags", "sl").param("types", "vocabulary,names"))
				.andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", "猫").param("tags", "sl").param("types", "vocabulary"))
				.andExpect(status().isOk());
	}

	@Test
	void tagsWithNoQueryReturnTheTaggedWordsPaged() throws Exception {
		mockMvc.perform(get(BASE).param("tags", "sl"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(2))
				.andExpect(jsonPath("$.content[*].result.entSeq", containsInAnyOrder(1012840, 1467640)))
				.andExpect(jsonPath("$.input.typed").value(nullValue()))
				.andExpect(jsonPath("$.input.deinflected", empty()));
		mockMvc.perform(get(BASE).param("tags", "sl").param("size", "1").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.page.number").value(1))
				.andExpect(jsonPath("$.page.totalElements").value(2));
	}

	@Test
	void noQueryAndNoTagsIs400() throws Exception {
		mockMvc.perform(get(BASE)).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", " ")).andExpect(status().isBadRequest());
	}

	@Test
	void severalTagsMustAllMatch() throws Exception {
		mockMvc.perform(get(BASE).param("tags", "sl,adj-i"))
				.andExpect(jsonPath("$.page.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].result.entSeq").value(1012840));
		mockMvc.perform(get(BASE).param("tags", "sl,v1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(0));
	}

	@Test
	void totalCountsEachEntryOnce() throws Exception {
		// 猫: the word, the kanji and 猫タワー; each once
		mockMvc.perform(get(BASE).param("q", "猫").param("types", "vocabulary,kanji"))
				.andExpect(jsonPath("$.page.totalElements").value(3));
		// the deinflected word is one hit, however many candidates reach it
		mockMvc.perform(get(BASE).param("q", "tabenakatta").param("types", "vocabulary"))
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.page.totalElements").value(1));
		// found through an alternative spelling: still one hit
		mockMvc.perform(get(BASE).param("q", "gakkoo").param("types", "vocabulary"))
				.andExpect(jsonPath("$.page.totalElements").value(
						org.hamcrest.Matchers.lessThanOrEqualTo(3)))
				.andExpect(jsonPath("$.page.totalElements").value(1));
	}

	@Test
	void typesSentencesReturnsSentencesRankedByMatchTier() throws Exception {
		mockMvc.perform(get(BASE).param("q", "eat").param("types", "sentences"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].type").value("sentences"))
				.andExpect(jsonPath("$.content[0].result.english").isNotEmpty())
				.andExpect(jsonPath("$.content[*].type", everyItem(is("sentences"))));
	}

	@Test
	void sentenceMatchingTheQueryInFullComesFirst() throws Exception {
		mockMvc.perform(get(BASE).param("q", "You should eat more fruit.").param("types", "sentences"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].result.id").value(193344))
				.andExpect(jsonPath("$.page.totalElements").value(3));
	}

	@Test
	void defaultSearchLeavesSentencesOut() throws Exception {
		mockMvc.perform(get(BASE).param("q", "eat"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].type", not(hasItem("sentences"))));
	}

	@Test
	void sentencesTypeWithTagsIs400() throws Exception {
		mockMvc.perform(get(BASE).param("q", "eat").param("tags", "sl").param("types", "sentences"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
		mockMvc.perform(get(BASE).param("q", "eat").param("tags", "sl").param("types", "vocabulary,sentences"))
				.andExpect(status().isBadRequest());
	}
}
