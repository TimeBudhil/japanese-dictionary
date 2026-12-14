package baddee.japanese_dictionary_services.vocabulary;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/** Checks R1.1 to R1.3, R1.5 and the vocabulary part of R7.5 over HTTP against the seed data (D99). */
class VocabularyModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/vocabulary";

	@Test
	void entryReturnsReadingsAndSensesInJmdictOrder() throws Exception {
		mockMvc.perform(get(BASE + "/1358280"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.entSeq").value(1358280))
				.andExpect(jsonPath("$.kanji", hasItems("食べる", "喰べる")))
				.andExpect(jsonPath("$.readings", hasItem("たべる")))
				.andExpect(jsonPath("$.senses[0].glosses", contains("to eat")))
				.andExpect(jsonPath("$.senses[0].partsOfSpeech", contains("v1", "vt")))
				.andExpect(jsonPath("$.senses[1].glosses",
						contains("to live on (e.g. a salary)", "to live off", "to subsist on")));
	}

	@Test
	void senseTagsAreJmdictCodesNotExpandedText() throws Exception {
		mockMvc.perform(get(BASE + "/1012840"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.senses[*].miscTags[*]", hasItem("sl")));
	}

	@Test
	void unknownEntryIsA404ProblemDetail() throws Exception {
		mockMvc.perform(get(BASE + "/999999999"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void exactMatchRanksBeforeLongerMatches() throws Exception {
		mockMvc.perform(get(BASE).param("q", "日本"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].kanji", hasItem("日本")))
				.andExpect(jsonPath("$.content[?(@.kanji[0] == '日本語')]").exists());
	}

	@Test
	void pageBeyondTenThousandHitsIsRejected() throws Exception {
		mockMvc.perform(get(BASE).param("q", "日本").param("page", "600").param("size", "20"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void containsKanjiListsActiveWordsUsingItCommonFirst() throws Exception {
		mockMvc.perform(get(BASE).param("containsKanji", "猫"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].kanji", hasItem("猫")))
				.andExpect(jsonPath("$.content[0].common").value(true))
				.andExpect(jsonPath("$.content[?(@.kanji[0] == '猫タワー')]").exists())
				.andExpect(jsonPath("$.page.totalElements").value(2));
	}

	@Test
	void containsKanjiIsPagedByPageAndSize() throws Exception {
		mockMvc.perform(get(BASE).param("containsKanji", "猫").param("page", "1").param("size", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.content[0].kanji[0]").value("猫タワー"))
				.andExpect(jsonPath("$.page.number").value(1))
				.andExpect(jsonPath("$.page.totalElements").value(2));
	}

	/**
	 * A retired entry keeps its Postgres row but has no search document (D76), so it is inserted into
	 * Postgres only, as the owner (the app's role is read-only), with a writing that contains 猫.
	 */
	@Test
	void retiredWordContainingTheKanjiIsNotReturned() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into vocab_entry (ent_seq, common, retired_at) values (9999001, true, now())"
					+ " on conflict do nothing");
			st.execute("insert into reading (kanji, text, ent_seq) select true, '猫又', 9999001"
					+ " where not exists (select 1 from reading where ent_seq = 9999001)");
		}
		mockMvc.perform(get(BASE).param("containsKanji", "猫").param("size", "100"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[?(@.entSeq == 9999001)]").isEmpty())
				.andExpect(jsonPath("$.page.totalElements").value(2));
	}

	// R7.5, vocabulary part. In the seed, やばい (1012840) and 猫 (1467640, a slang sense) carry sl.

	@Test
	void tagFilterReturnsOnlyWordsTaggedSlang() throws Exception {
		mockMvc.perform(get(BASE).param("tags", "sl"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(2))
				.andExpect(jsonPath("$.content[*].entSeq", containsInAnyOrder(1012840, 1467640)));
	}

	@Test
	void twoTagsReturnOnlyWordsCarryingBoth() throws Exception {
		// sl alone is やばい and 猫; adding adj-i (a part of speech) leaves やばい.
		mockMvc.perform(get(BASE).param("tags", "sl,adj-i"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].entSeq").value(1012840));
		mockMvc.perform(get(BASE).param("tags", "sl,v1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(0));
	}

	@Test
	void tagFilterWithNoQueryIsPaged() throws Exception {
		mockMvc.perform(get(BASE).param("tags", "sl").param("size", "1").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.page.totalElements").value(2))
				.andExpect(jsonPath("$.page.number").value(1));
	}

	@Test
	void tagFilterWithAQueryNarrowsTheQueryResults() throws Exception {
		mockMvc.perform(get(BASE).param("q", "猫").param("tags", "sl"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].entSeq").value(1467640));
		mockMvc.perform(get(BASE).param("q", "猫"))
				.andExpect(jsonPath("$.page.totalElements").value(2));
	}

	@Test
	void unknownTagIsA400() throws Exception {
		mockMvc.perform(get(BASE).param("tags", "sl,notatag"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
	}
}
