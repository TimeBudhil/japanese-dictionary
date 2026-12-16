package baddee.japanese_dictionary_services.vocabulary;

import static org.assertj.core.api.Assertions.assertThat;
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

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/** Checks R1.1 to R1.3, R1.5 and the vocabulary part of R7.5 over HTTP against the seed data (D99). */
class VocabularyModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/vocabulary";

	@Autowired
	private VocabularyApi vocabulary;

	private List<VocabCandidate> candidates(String query) {
		return vocabulary.findCandidates(query, PageRequest.of(0, 20)).getContent();
	}

	/** A conjugated Japanese query finds its entry by token (R1.4). */
	@Test
	void conjugatedQueryFindsTheEntryByToken() {
		assertThat(candidates("食べた")).extracting(VocabCandidate::entSeq).contains(1358280L);
	}

	/** A katakana query finds the hiragana reading, by the kana-folding analyzer (R1.4, D14). */
	@Test
	void kanaVariantQueryFindsTheEntry() {
		assertThat(candidates("タベル")).extracting(VocabCandidate::entSeq).contains(1358280L);
		assertThat(candidates("ニホンゴ")).extracting(VocabCandidate::entSeq).contains(1464530L);
	}

	/**
	 * The exact-gloss tier ignores a leading "to " and a trailing parenthetical (R1.4, user decision
	 * 2026-12-15): q=cat ranks 猫 ("cat (esp. the domestic cat, Felis catus)") first.
	 */
	@Test
	void catRanksTheCatEntryFirstInTheExactTier() {
		List<VocabCandidate> found = candidates("cat");
		assertThat(found.get(0).entSeq()).isEqualTo(1467640L);
		assertThat(found.get(0).tier()).isEqualTo(MatchTier.EXACT);
	}

	/** q=eat ranks 食べる ("to eat") first, in the exact tier (R1.4). */
	@Test
	void eatRanksTheEatEntryFirstInTheExactTier() {
		List<VocabCandidate> found = candidates("eat");
		assertThat(found.get(0).entSeq()).isEqualTo(1358280L);
		assertThat(found.get(0).tier()).isEqualTo(MatchTier.EXACT);
	}

	/** The query is normalized the same way: "to eat" and "Cat (animal)" find the same entries. */
	@Test
	void theQueryIsNormalizedLikeTheGloss() {
		assertThat(candidates("to eat").get(0).entSeq()).isEqualTo(1358280L);
		assertThat(candidates("CAT").get(0).entSeq()).isEqualTo(1467640L);
	}

	/** q=cat still ranks an entry whose gloss is exactly "cat" in the exact tier (R1.4). */
	@Test
	void exactGlossRanksInTheExactTier() throws Exception {
		String doc = "{\"id\":\"9000016\",\"kanji\":[],\"readings\":[\"きゃっと\"],\"glosses\":[\"cat\"],"
				+ "\"common\":false,\"pos\":[\"n\"],\"misc\":[]}";
		esRequest("PUT", "/vocab/_doc/9000016?refresh=true", doc);
		try {
			List<VocabCandidate> found = candidates("cat");
			assertThat(found.stream().filter(c -> c.entSeq() == 9000016L).findFirst().orElseThrow().tier())
					.isEqualTo(MatchTier.EXACT);
		}
		finally {
			esRequest("DELETE", "/vocab/_doc/9000016?refresh=true", null);
		}
	}

	private static void esRequest(String method, String path, String json) throws Exception {
		HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(elasticsearchUrl() + path))
				.header("Content-Type", "application/json");
		HttpResponse<String> r = HttpClient.newHttpClient().send(
				b.method(method, json == null ? HttpRequest.BodyPublishers.noBody()
						: HttpRequest.BodyPublishers.ofString(json)).build(),
				HttpResponse.BodyHandlers.ofString());
		if (r.statusCode() / 100 != 2) {
			throw new IllegalStateException(r.statusCode() + " " + r.body());
		}
	}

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

	// Batch id reads (D177): GET /api/v1/vocabulary?ids=, up to 100, in the requested order, retired included (D76).

	@Test
	void batchReadReturnsTheEntriesInTheRequestedOrderAndOmitsUnknownIds() throws Exception {
		mockMvc.perform(get(BASE).param("ids", "1467640,999999999,1358280"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].entSeq", contains(1467640, 1358280)))
				.andExpect(jsonPath("$[1].senses[0].glosses", contains("to eat")));
	}

	@Test
	void batchReadReturnsARetiredEntry() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into vocab_entry (ent_seq, common, retired_at) values (9999101, false, now())"
					+ " on conflict do nothing");
			st.execute("insert into reading (kanji, text, ent_seq) select true, '消えた語', 9999101"
					+ " where not exists (select 1 from reading where ent_seq = 9999101)");
		}
		mockMvc.perform(get(BASE).param("ids", "9999101"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].entSeq").value(9999101))
				.andExpect(jsonPath("$[0].kanji", contains("消えた語")));
	}

	@Test
	void batchReadAcceptsOneHundredIdsAndRejectsOneHundredAndOne() throws Exception {
		mockMvc.perform(get(BASE).param("ids", ids(100))).andExpect(status().isOk());
		mockMvc.perform(get(BASE).param("ids", ids(101)))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(400));
	}

	@Test
	void batchReadWithANonNumericIdIsA400() throws Exception {
		mockMvc.perform(get(BASE).param("ids", "abc")).andExpect(status().isBadRequest());
	}

	private static String ids(int n) {
		return java.util.stream.LongStream.rangeClosed(1, n).mapToObj(Long::toString)
				.collect(java.util.stream.Collectors.joining(","));
	}

	/** D172: one call exact-matches a set of forms; unknown forms are absent, retired/unknown never throw. */
	@Test
	void findExactEntSeqsMatchesEachFormInOneCall() {
		java.util.Map<String, Long> found = vocabulary.findExactEntSeqs(List.of("猫", "食べる", "存在しない語"));
		assertThat(found).containsEntry("猫", 1467640L).containsEntry("食べる", 1358280L)
				.doesNotContainKey("存在しない語");
		assertThat(vocabulary.findExactEntSeqs(List.of())).isEmpty();
	}

	/** One call returns every exact entry of each form, full, so the caller can pick by reading. */
	@Test
	void findExactEntriesReturnsFullEntriesPerForm() {
		java.util.Map<String, List<VocabEntryDetail>> found = vocabulary.findExactEntries(List.of("猫", "存在しない語"));
		assertThat(found).containsOnlyKeys("猫");
		assertThat(found.get("猫")).extracting(VocabEntryDetail::entSeq).contains(1467640L);
		assertThat(vocabulary.findExactEntries(List.of())).isEmpty();
	}
}
