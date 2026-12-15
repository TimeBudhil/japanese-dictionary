package baddee.japanese_dictionary_services.vocabulary;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/** Checks R9.1 over HTTP against the seed's furigana table (D156), and the lookup task 19 reuses. */
class FuriganaModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/vocabulary";

	@Autowired
	private VocabularyApi vocabulary;

	@Test
	void taberuAlignsKanjiRunWithItsKana() throws Exception {
		mockMvc.perform(get(BASE + "/1358280"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.furigana[?(@.writing=='食べる' && @.reading=='たべる')].segments[*].text")
						.value(contains("食", "べる")))
				.andExpect(jsonPath("$.furigana[?(@.writing=='食べる' && @.reading=='たべる')].segments[*].reading")
						.value(contains("た", null)));
	}

	@Test
	void aCompoundReadAsOneUnitIsOneSegment() throws Exception {
		// The seed has no 今日; 日本 is the same case: two kanji read together (にほん).
		mockMvc.perform(get(BASE + "/1582710"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.furigana[?(@.writing=='日本' && @.reading=='にほん')].segments", hasSize(1)))
				.andExpect(jsonPath("$.furigana[?(@.writing=='日本' && @.reading=='にほん')].segments[0].text")
						.value(contains("日本")))
				.andExpect(jsonPath("$.furigana[?(@.writing=='日本' && @.reading=='にほん')].segments[0].reading")
						.value(contains("にほん")));
	}

	@Test
	void aKanaOnlyWordHasSegmentsWithNoReadingNotAnError() throws Exception {
		mockMvc.perform(get(BASE + "/1016840"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.furigana[0].segments[0].text").value("アトピー"))
				.andExpect(jsonPath("$.furigana[0].segments[0].reading").value(nullValue()));
	}

	@Test
	void lookupByWritingAndReadingReturnsOrderedSegmentsForReuse() {
		List<FuriganaSegment> segments = vocabulary.findFurigana("日本語", "にっぽんご").orElseThrow();
		assertEquals(List.of(new FuriganaSegment("日本", "にっぽん"), new FuriganaSegment("語", "ご")), segments);
	}

	@Test
	void lookupOfAnUnlistedPairIsEmpty() {
		assertTrue(vocabulary.findFurigana("日本語", "ねこ").isEmpty());
	}
}
