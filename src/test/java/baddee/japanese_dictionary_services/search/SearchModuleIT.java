package baddee.japanese_dictionary_services.search;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.in;
import static org.hamcrest.Matchers.is;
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

/** Checks R7.1 and R7.4 over HTTP at {@code GET /api/v1/search} against the seed data (D99). */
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
}
