package baddee.japanese_dictionary_services.lists;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/** Checks the word-list part of R8.1 and R8.2 over HTTP against the seed data (D99, D160). */
class ListsModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/lists";

	@Test
	void catalogueListsEveryWordListSlug() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].slug", hasItems("common-words", "pos-noun", "pos-verb-ichidan",
						"pos-adjective-i", "pos-adjective-na", "pos-adverb", "expressions", "slang")))
				.andExpect(jsonPath("$[0].title").isString())
				.andExpect(jsonPath("$[0].kind").value("WORDS"));
	}

	@Test
	void unknownSlugIsA404ProblemDetail() throws Exception {
		mockMvc.perform(get(BASE + "/no-such-list"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void writesAreMethodNotAllowed() throws Exception {
		mockMvc.perform(post(BASE + "/slang")).andExpect(status().isMethodNotAllowed());
		mockMvc.perform(delete(BASE + "/slang")).andExpect(status().isMethodNotAllowed());
		mockMvc.perform(post(BASE)).andExpect(status().isMethodNotAllowed());
	}

	@Test
	void slangListHoldsOnlySlangWordsWithTheSearchHitFields() throws Exception {
		mockMvc.perform(get(BASE + "/slang"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", hasItems(1012840, 1467640)))
				.andExpect(jsonPath("$.content", hasSize(2)))
				.andExpect(jsonPath("$.content[0].entSeq").isNumber())
				.andExpect(jsonPath("$.content[0].tier").isString())
				.andExpect(jsonPath("$.content[0].common").isBoolean());
	}

	@Test
	void commonWordsListHoldsOnlyCommonWords() throws Exception {
		mockMvc.perform(get(BASE + "/common-words"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements", greaterThan(0)))
				.andExpect(jsonPath("$.content[*].common", everyItem(is(true))))
				.andExpect(jsonPath("$.content[*].entSeq", hasItem(1358280)));
	}

	@Test
	void partOfSpeechListFiltersByCode() throws Exception {
		mockMvc.perform(get(BASE + "/pos-verb-ichidan"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", hasItem(1358280)))
				.andExpect(jsonPath("$.content[*].entSeq", everyItem(is(1358280))));
	}

	@Test
	void listWithNoCodeInTheDataIsAnEmptyPage() throws Exception {
		mockMvc.perform(get(BASE + "/expressions"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(0)));
	}

	@Test
	void sizeOver100IsA400() throws Exception {
		mockMvc.perform(get(BASE + "/slang").param("size", "101")).andExpect(status().isBadRequest());
	}
}
