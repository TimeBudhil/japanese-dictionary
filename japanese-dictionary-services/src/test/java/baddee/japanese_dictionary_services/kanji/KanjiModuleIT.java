package baddee.japanese_dictionary_services.kanji;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/**
 * Checks R2.1 to R2.5 over HTTP against the seed data (D99). Expected values are read off
 * docker/postgres/seed/seed.sql: 10 active kanji, 17 radicals, ⺉ and 㐆 contain none.
 */
class KanjiModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/kanji";

	@Autowired
	private KanjiApi kanjiApi;

	@Value("${spring.datasource.url}")
	private String jdbcUrl;

	@Test
	void kanjiReturnsReadingsMeaningsAndStrokePaths() throws Exception {
		mockMvc.perform(get(BASE + "/猫"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.character").value("猫"))
				.andExpect(jsonPath("$.onyomi", contains("ビョウ")))
				.andExpect(jsonPath("$.kunyomi", contains("ねこ")))
				.andExpect(jsonPath("$.meanings", contains("cat")))
				.andExpect(jsonPath("$.strokeCount").value(11))
				.andExpect(jsonPath("$.strokePaths", not(empty())))
				.andExpect(jsonPath("$.strokePaths[0]", notNullValue()));
	}

	@Test
	void bareRowIsReturnedUnchanged() throws Exception {
		mockMvc.perform(get(BASE + "/⺉"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.character").value("⺉"))
				.andExpect(jsonPath("$.codepoint").doesNotExist())
				.andExpect(jsonPath("$.onyomi", empty()))
				.andExpect(jsonPath("$.meanings", empty()))
				.andExpect(jsonPath("$.radicals", empty()))
				.andExpect(jsonPath("$.strokePaths", hasSize(2)));
	}

	@Test
	void unknownCharacterIsA404ProblemDetail() throws Exception {
		mockMvc.perform(get(BASE + "/あ"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void radicalSearchRequiresAllRadicalsAndOrdersByStrokes() throws Exception {
		mockMvc.perform(get(BASE).param("radicals", "化", "木"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("休", "体")));
	}

	@Test
	void strokesAndJoyoFiltersCombine() throws Exception {
		// 猫 is the only 11-stroke kanji in the seed, and it is joyo.
		mockMvc.perform(get(BASE).param("radicals", "田").param("strokes", "11").param("joyo", "true"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("猫")))
				.andExpect(jsonPath("$.content[*].strokeCount", everyItem(is(11))))
				.andExpect(jsonPath("$.content[*].joyo", everyItem(is(true))));
		// 木 matches 休(6) 体(7) 本(5) 校(10); strokes=6 keeps only 休.
		mockMvc.perform(get(BASE).param("radicals", "木").param("strokes", "6"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("休")));
		mockMvc.perform(get(BASE).param("radicals", "田").param("strokes", "11").param("joyo", "false"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", empty()));
	}

	@Test
	void radicalsAreGroupedByStrokeCountWithKanjiCounts() throws Exception {
		mockMvc.perform(get("/api/v1/radicals"))
				.andExpect(status().isOk())
				// One group per stroke count among the 17 seed radicals, ascending.
				.andExpect(jsonPath("$[*].strokeCount", contains(1, 2, 3, 4, 5, 6, 7, 9)))
				.andExpect(jsonPath("$[0].radicals[*].character", contains("一")))
				.andExpect(jsonPath("$[1].radicals[*].character", contains("亠", "冖", "化")))
				.andExpect(jsonPath("$[3].radicals[*].character", contains("五", "日", "木", "父")))
				// Counts are the kanji rows in kanji_radical: 木 in 休 体 本 校, 一 in 体 本, 化 in 休 体, 日 in 日 書.
				.andExpect(jsonPath("$[?(@.strokeCount == 4)].radicals[?(@.character == '木')].kanjiCount",
						contains(4)))
				.andExpect(jsonPath("$[0].radicals[0].kanjiCount").value(2))
				.andExpect(jsonPath("$[1].radicals[2].kanjiCount").value(2))
				.andExpect(jsonPath("$[3].radicals[1].kanjiCount").value(2))
				.andExpect(jsonPath("$[7].radicals[0].kanjiCount").value(1));
	}

	// R2.5: kanji text search (D113). Seed data: 猫 (cat, ねこ, ビョウ, freq 1702), 本 (book, ホン, もと, freq 10).

	@Test
	void textSearchFindsCatByMeaningAndByKanaReading() throws Exception {
		mockMvc.perform(get(BASE).param("q", "cat"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("猫"));
		mockMvc.perform(get(BASE).param("q", "ねこ"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("猫"));
	}

	@Test
	void textSearchConvertsRomajiToKanaThroughNormalization() throws Exception {
		mockMvc.perform(get(BASE).param("q", "neko"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("猫"));
	}

	@Test
	void textSearchMatchesKatakanaOnyomiFromHiraganaQuery() throws Exception {
		mockMvc.perform(get(BASE).param("q", "びょう"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("猫"));
	}

	@Test
	void textSearchByCharactersReturnsEachKanjiInTheText() throws Exception {
		mockMvc.perform(get(BASE).param("q", "日本語"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", containsInAnyOrder("日", "本", "語")))
				// Equal tier, so ordered by frequency: 日 (1), 本 (10), 語 (301).
				.andExpect(jsonPath("$.content[*].character", contains("日", "本", "語")));
	}

	@Test
	void exactMatchRanksBeforePrefixMatchAndTiesFollowFrequency() throws Exception {
		// "word" is an exact meaning of 語 only.
		mockMvc.perform(get(BASE).param("q", "word"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("語"));
		// "s" is only a prefix (sun, study, sleep, ...), so frequency decides: 日 (1) first.
		mockMvc.perform(get(BASE).param("q", "s").param("size", "100"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("日"));
	}

	@Test
	void prefixMatchesAreFoundAfterExactOnes() throws Exception {
		// Exact meaning "day" (日, freq 1) vs prefix of "day off" is the same kanji 休 (642): 日 must precede 休.
		mockMvc.perform(get(BASE).param("q", "day"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("日", "休")));
		// The kunyomi marker "." is ignored: 食's く.う is the prefix hit for く.
		mockMvc.perform(get(BASE).param("q", "く"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("食")));
	}

	@Test
	void textSearchIsPaged() throws Exception {
		mockMvc.perform(get(BASE).param("q", "日本語").param("size", "2").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("語")))
				.andExpect(jsonPath("$.page.totalElements").value(3))
				.andExpect(jsonPath("$.page.totalPages").value(2));
	}

	@Test
	void textSearchNeverReturnsBareRows() throws Exception {
		mockMvc.perform(get(BASE).param("q", "⺉"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", empty()));
	}

	@Test
	void textSearchNeverReturnsRetiredKanji() throws Exception {
		// The only write in this class: a retired kanji with meaning "cat" and the best frequency,
		// inserted as the owner and removed again so the shared data is unchanged.
		try (Connection owner = DriverManager.getConnection(jdbcUrl, "dictionary_owner", "dictionary_owner");
				Statement statement = owner.createStatement()) {
			statement.executeUpdate("""
					insert into kanji (character, codepoint, onyomi, kunyomi, nanori, meanings, frequency, retired_at)
					values ('猯', '732f', '{}', '{}', '{}', array['cat']::text[], 1, now())""");
			try {
				mockMvc.perform(get(BASE).param("q", "cat"))
						.andExpect(status().isOk())
						.andExpect(jsonPath("$.content[*].character", contains("猫")));
				mockMvc.perform(get(BASE).param("q", "猯"))
						.andExpect(status().isOk())
						.andExpect(jsonPath("$.content", empty()));
			}
			finally {
				statement.executeUpdate("delete from kanji where character = '猯'");
			}
		}
		catch (SQLException e) {
			throw new IllegalStateException(e);
		}
	}

	@Test
	void publicApiReturnsRankedCandidatesWithTheirMatchTier() {
		var candidates = kanjiApi.findCandidates("day", 10);

		org.assertj.core.api.Assertions.assertThat(candidates)
				.extracting(c -> c.kanji().character(), KanjiCandidate::exact)
				.containsExactly(org.assertj.core.groups.Tuple.tuple("日", true), org.assertj.core.groups.Tuple.tuple("休", false));
	}

	@Test
	void textSearchRejectsBadInputWith400() throws Exception {
		mockMvc.perform(get(BASE).param("q", "a".repeat(101))).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", "cat").param("radicals", "日")).andExpect(status().isBadRequest());
	}

	// Batch reads (D177): GET /api/v1/kanji?chars=, up to 100 characters, in the requested order, retired included (D76).

	@Test
	void batchReadReturnsTheKanjiInTheRequestedOrderAndOmitsUnknownCharacters() throws Exception {
		mockMvc.perform(get(BASE).param("chars", "猫あ日"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].character", contains("猫", "日")))
				.andExpect(jsonPath("$[0].meanings", contains("cat")))
				.andExpect(jsonPath("$[0].strokePaths", not(empty())));
	}

	@Test
	void batchReadAlsoAcceptsCommaSeparatedCharacters() throws Exception {
		mockMvc.perform(get(BASE).param("chars", "日,猫"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].character", contains("日", "猫")));
	}

	@Test
	void batchReadReturnsARetiredKanji() throws Exception {
		try (Connection owner = DriverManager.getConnection(jdbcUrl, "dictionary_owner", "dictionary_owner");
				Statement statement = owner.createStatement()) {
			statement.executeUpdate("""
					insert into kanji (character, codepoint, onyomi, kunyomi, nanori, meanings, frequency, retired_at)
					values ('猯', '732f', '{}', '{}', '{}', array['badger']::text[], 1, now())
					on conflict do nothing""");
			try {
				mockMvc.perform(get(BASE).param("chars", "猯"))
						.andExpect(status().isOk())
						.andExpect(jsonPath("$[0].character").value("猯"))
						.andExpect(jsonPath("$[0].meanings", contains("badger")));
			}
			finally {
				statement.executeUpdate("delete from kanji where character = '猯'");
			}
		}
		catch (SQLException e) {
			throw new IllegalStateException(e);
		}
	}

	@Test
	void batchReadAcceptsOneHundredCharactersAndRejectsOneHundredAndOne() throws Exception {
		mockMvc.perform(get(BASE).param("chars", "日".repeat(100))).andExpect(status().isOk());
		mockMvc.perform(get(BASE).param("chars", "日".repeat(101)))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(400));
	}

	// Radical availability (R40, D191). Seed: 化 is in 休 and 体; 木 in 休 体 本 校; 日 only in 日 書.

	private static final String RADICALS = "/api/v1/radicals";

	@Test
	void withNoSelectionAvailableEqualsHavingKanji() throws Exception {
		mockMvc.perform(get(RADICALS))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].radicals[?(@.kanjiCount > 0)].available", everyItem(is(true))))
				.andExpect(jsonPath("$[*].radicals[?(@.kanjiCount == 0)].available", everyItem(is(false))));
	}

	@Test
	void selectedRadicalMakesOnlyCombiningRadicalsAvailable() throws Exception {
		// 化 appears in 休 {化,木} and 体 {一,化,木}: 木 and 一 combine, 日 does not.
		mockMvc.perform(get(RADICALS).param("selected", "化"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].radicals[?(@.character == '木')].available", contains(true)))
				.andExpect(jsonPath("$[*].radicals[?(@.character == '一')].available", contains(true)))
				.andExpect(jsonPath("$[*].radicals[?(@.character == '化')].available", contains(true)))
				.andExpect(jsonPath("$[*].radicals[?(@.character == '日')].available", contains(false)))
				.andExpect(jsonPath("$[*].radicals[?(@.character == '田')].available", contains(false)));
		// 化 + 一 leaves only 体, which holds 木 too.
		mockMvc.perform(get(RADICALS).param("selected", "化", "一"))
				.andExpect(jsonPath("$[*].radicals[?(@.character == '木')].available", contains(true)))
				.andExpect(jsonPath("$[*].radicals[?(@.character == '冖')].available", contains(false)));
	}

	@Test
	void bareRowsAndRetiredKanjiDoNotMakeARadicalAvailable() throws Exception {
		// 一 and 化 only share kanji that are active; a retired kanji holding 化 and 田 must not make 田 available,
		// and the bare row ⺉ (codepoint null) holding 化 and 日 must not make 日 available.
		try (Connection owner = DriverManager.getConnection(jdbcUrl, "dictionary_owner", "dictionary_owner");
				Statement statement = owner.createStatement()) {
			statement.executeUpdate("""
					insert into kanji (character, codepoint, onyomi, kunyomi, nanori, meanings, frequency, retired_at)
					values ('猯', '732f', '{}', '{}', '{}', '{}', 1, now())""");
			statement.executeUpdate("insert into kanji_radical (kanji, radical) values ('猯', '化'), ('猯', '田'), ('⺉', '化'), ('⺉', '日')");
			try {
				mockMvc.perform(get(RADICALS).param("selected", "化"))
						.andExpect(jsonPath("$[*].radicals[?(@.character == '田')].available", contains(false)))
						.andExpect(jsonPath("$[*].radicals[?(@.character == '日')].available", contains(false)))
						.andExpect(jsonPath("$[*].radicals[?(@.character == '木')].available", contains(true)));
			}
			finally {
				statement.executeUpdate("delete from kanji_radical where kanji in ('猯') or (kanji = '⺉' and radical in ('化', '日'))");
				statement.executeUpdate("delete from kanji where character = '猯'");
			}
		}
		catch (SQLException e) {
			throw new IllegalStateException(e);
		}
	}

	@Test
	void unknownSelectedRadicalIsA400ProblemDetail() throws Exception {
		mockMvc.perform(get(RADICALS).param("selected", "x"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(400));
	}
}
