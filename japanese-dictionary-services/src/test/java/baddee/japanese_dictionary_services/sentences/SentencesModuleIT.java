package baddee.japanese_dictionary_services.sentences;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.not;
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

/** Checks R4.1 and R4.2 over HTTP against the seed data (D99). */
class SentencesModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/sentences";

	@Test
	void sentenceByIdReturnsTextWithoutRawIndexWords() throws Exception {
		mockMvc.perform(get(BASE + "/170682"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(170682))
				.andExpect(jsonPath("$.japanese").value("最近の猫はネズミを食べない。"))
				.andExpect(jsonPath("$.english").value("Modern cats don't eat rats."))
				.andExpect(jsonPath("$", not(hasKey("indexWords"))))
				.andExpect(jsonPath("$", not(hasKey("index_words"))));
	}

	@Test
	void unknownIdIsA404ProblemDetail() throws Exception {
		mockMvc.perform(get(BASE + "/999999999"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404));
	}

	/** A retired sentence keeps its Postgres row and has no search document (D76, D98). */
	@Test
	void retiredSentenceIsReturnedUnchanged() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into example_sentence (id, source, japanese, english, index_words, retired_at)"
					+ " values (9999001, 'tanaka-corpus', '消えた文。', 'A retired sentence.', '消える{消えた}', now())"
					+ " on conflict do nothing");
		}
		mockMvc.perform(get(BASE + "/9999001"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.japanese").value("消えた文。"))
				.andExpect(jsonPath("$.english").value("A retired sentence."));
	}

	@Test
	void wordSearchReturnsOnlySentencesListingTheHeadwordGoodExampleFirstThenShorterThenId() throws Exception {
		// Seed: 193344 is marked ~ for 食べる; 170682 (14 chars) is shorter than 207310.
		mockMvc.perform(get(BASE).param("word", "食べる"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(3))
				.andExpect(jsonPath("$.content[*].id", contains(193344, 170682, 207310)))
				.andExpect(jsonPath("$.content[0]", not(hasKey("indexWords"))));
	}

	@Test
	void wordSearchOnlyMatchesTheHeadwordNotOtherText() throws Exception {
		// 魚 is only in 207310; 果物 only in 193344.
		mockMvc.perform(get(BASE).param("word", "魚"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].id", contains(207310)));
	}

	@Test
	void wordSearchIsPaged() throws Exception {
		mockMvc.perform(get(BASE).param("word", "食べる").param("size", "1").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.content[0].id").value(170682))
				.andExpect(jsonPath("$.page.number").value(1))
				.andExpect(jsonPath("$.page.totalElements").value(3));
	}

	@Test
	void headwordWithNoSentencesReturnsAnEmptyPage() throws Exception {
		mockMvc.perform(get(BASE).param("word", "存在しない"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(0))
				.andExpect(jsonPath("$.page.totalElements").value(0));
	}

	@Test
	void sizeOver100IsA400() throws Exception {
		mockMvc.perform(get(BASE).param("word", "食べる").param("size", "101"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
	}

	/** R4.5: dictionary words of the seed sentence link to their vocab entry; the rest have no link. */
	@Test
	void detailSplitsIntoWordSegmentsLinkedToVocabByDictionaryForm() throws Exception {
		mockMvc.perform(get(BASE + "/170682"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.segments[*].surface",
						contains("最近", "の", "猫", "は", "ネズミ", "を", "食べない")))
				.andExpect(jsonPath("$.segments[2].dictionaryForm").value("猫"))
				.andExpect(jsonPath("$.segments[2].entSeq").value(1467640))
				.andExpect(jsonPath("$.segments[6].dictionaryForm").value("食べる"))
				.andExpect(jsonPath("$.segments[6].entSeq").value(1358280));
	}

	/** R4.5: particles and words absent from the dictionary have a null link and cause no error. */
	@Test
	void segmentsWithNoVocabMatchHaveNoLink() throws Exception {
		mockMvc.perform(get(BASE + "/170682"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.segments[1].surface").value("の"))
				.andExpect(jsonPath("$.segments[1].entSeq").doesNotExist())
				.andExpect(jsonPath("$.segments[3].entSeq").doesNotExist())
				.andExpect(jsonPath("$.segments[5].entSeq").doesNotExist());
	}

	/** R9.2: a kanji word linked to a vocab entry carries the stored furigana of its dictionary form (D156). */
	@Test
	void kanjiWordsCarryFuriganaSegmentsLookedUpFromTheirVocabEntry() throws Exception {
		mockMvc.perform(get(BASE + "/170682"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.segments[2].furigana[*].text").value(contains("猫")))
				.andExpect(jsonPath("$.segments[2].furigana[*].reading").value(contains("ねこ")))
				.andExpect(jsonPath("$.segments[6].furigana[*].text").value(contains("食", "べる")))
				.andExpect(jsonPath("$.segments[6].furigana[*].reading").value(contains("た", null)));
	}

	/** R9.2: every kanji run of the seed sentence (最近, 猫, 食べ) has a reading segment. */
	@Test
	void everyKanjiRunInTheSentenceHasAReadingSegment() throws Exception {
		mockMvc.perform(get(BASE + "/170682"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.segments[0].furigana[*].text").value(contains("最", "近")))
				.andExpect(jsonPath("$.segments[0].furigana[*].reading").value(contains("さい", "きん")));
	}

	/** R9.2: a word with no stored furigana (particle, kana-only) shows without a reading and breaks nothing. */
	@Test
	void wordsWithNoStoredFuriganaHaveAnEmptyListAndBreakNothing() throws Exception {
		mockMvc.perform(get(BASE + "/170682"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.segments[1].furigana.length()").value(0))
				.andExpect(jsonPath("$.segments[4].furigana.length()").value(0))
				.andExpect(jsonPath("$.segments[2].furigana.length()").value(1));
	}

	@Test
	void sentenceWithNoSplittableWordsHasEmptySegments() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into example_sentence (id, source, japanese, english, index_words)"
					+ " values (9999010, 'tanaka-corpus', '。。。', null, '')"
					+ " on conflict do nothing");
		}
		mockMvc.perform(get(BASE + "/9999010"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.segments.length()").value(0));
	}

	// --- R4.3: text search on the tokenized analyzers (D158) ---

	@Test
	void textSearchOnEnglishReturnsSentencesContainingTheWord() throws Exception {
		mockMvc.perform(get(BASE).param("q", "eat"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(org.hamcrest.Matchers.greaterThan(0)))
				.andExpect(jsonPath("$.content[*].id", org.hamcrest.Matchers.hasItem(170682)))
				.andExpect(jsonPath("$.content[*].english",
						org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.containsStringIgnoringCase("eat"))))
				.andExpect(jsonPath("$.content[0]", not(hasKey("indexWords"))));
	}

	@Test
	void textSearchOnJapaneseMatchesThePhrase() throws Exception {
		mockMvc.perform(get(BASE).param("q", "ネズミ"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].id", contains(170682)));
	}

	@Test
	void retiredSentenceIsNotReturnedByTextSearch() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into example_sentence (id, source, japanese, english, index_words, retired_at)"
					+ " values (9999002, 'tanaka-corpus', '消えた文。', 'A zzretiredzz sentence.', '消える{消えた}', now())"
					+ " on conflict do nothing");
		}
		mockMvc.perform(get(BASE).param("q", "zzretiredzz"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(0));
	}

	@Test
	void textSearchWithNoMatchReturnsAnEmptyPage() throws Exception {
		mockMvc.perform(get(BASE).param("q", "qqxxnomatchxxqq"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(0))
				.andExpect(jsonPath("$.page.totalElements").value(0));
	}

	@Test
	void textSearchIsPagedAndRejectsSizeOver100() throws Exception {
		mockMvc.perform(get(BASE).param("q", "eat").param("size", "101"))
				.andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE).param("q", "eat").param("size", "1").param("page", "0"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1));
	}

	/** A conjugated form finds sentences through its dictionary form (kuromoji base form). */
	@Test
	void japaneseConjugatedFormMatchesSentencesWithOtherInflections() throws Exception {
		// 食べた is not in any seed sentence; 食べない (170682), 食べよう (207310), 食べる (193344) are.
		mockMvc.perform(get(BASE).param("q", "食べた"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].id",
						org.hamcrest.Matchers.hasItems(170682, 207310, 193344)));
	}

	/** A token inside a longer sentence matches without the whole phrase. */
	@Test
	void japaneseTokenMatchesInsideALongerSentence() throws Exception {
		mockMvc.perform(get(BASE).param("q", "缶"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].id", contains(207310)));
	}

	/** English is stemmed: eating finds "eat". */
	@Test
	void englishVariantMatchesTheStem() throws Exception {
		mockMvc.perform(get(BASE).param("q", "eating"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].id", org.hamcrest.Matchers.hasItem(170682)));
	}

	// Batch id reads (D177): GET /api/v1/sentences?ids=, up to 100, in the requested order, retired included (D98).

	@Test
	void batchReadReturnsTheSentencesInTheRequestedOrderAndOmitsUnknownIds() throws Exception {
		mockMvc.perform(get(BASE).param("ids", "193344,999999999,170682"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].id", contains(193344, 170682)))
				.andExpect(jsonPath("$[1].japanese").value("最近の猫はネズミを食べない。"))
				.andExpect(jsonPath("$[0]", not(hasKey("indexWords"))));
	}

	@Test
	void batchReadReturnsARetiredSentence() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into example_sentence (id, source, japanese, english, index_words, retired_at)"
					+ " values (9999001, 'tanaka-corpus', '消えた文。', 'A retired sentence.', '消える{消えた}', now())"
					+ " on conflict do nothing");
		}
		mockMvc.perform(get(BASE).param("ids", "9999001"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].id").value(9999001))
				.andExpect(jsonPath("$[0].english").value("A retired sentence."));
	}

	@Test
	void batchReadAcceptsOneHundredIdsAndRejectsOneHundredAndOne() throws Exception {
		mockMvc.perform(get(BASE).param("ids", ids(100))).andExpect(status().isOk());
		mockMvc.perform(get(BASE).param("ids", ids(101)))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(400));
	}

	private static String ids(int n) {
		return java.util.stream.LongStream.rangeClosed(1, n).mapToObj(Long::toString)
				.collect(java.util.stream.Collectors.joining(","));
	}
}
