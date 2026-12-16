package baddee.japanese_dictionary_services.lists;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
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
		mockMvc.perform(get(BASE + "/pos-adjective-na"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(0)));
	}

	@Test
	void sizeOver100IsA400() throws Exception {
		mockMvc.perform(get(BASE + "/slang").param("size", "101")).andExpect(status().isBadRequest());
	}

	@Test
	void catalogueListsTheKanjiListsWithKindKanji() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].slug", hasItems("joyo-grade-1", "joyo-grade-8", "joyo", "old-jlpt-4",
						"old-jlpt-1", "kanji-frequency")))
				.andExpect(jsonPath("$[?(@.slug=='joyo-grade-1')].kind").value("KANJI"));
	}

	@Test
	void jouyouGrade1ListHoldsOnlyGrade1Kanji() throws Exception {
		mockMvc.perform(get(BASE + "/joyo-grade-1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", containsInAnyOrder("日", "本", "学", "校", "休")))
				.andExpect(jsonPath("$.content[*].grade", everyItem(is(1))));
	}

	@Test
	void kanjiEntriesCarryTheKanjiSummaryFields() throws Exception {
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("size", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("日"))
				.andExpect(jsonPath("$.content[0].onyomi").isArray())
				.andExpect(jsonPath("$.content[0].kunyomi").isArray())
				.andExpect(jsonPath("$.content[0].meanings").isArray())
				.andExpect(jsonPath("$.content[0].strokeCount").value(4))
				.andExpect(jsonPath("$.content[0].grade").value(1))
				.andExpect(jsonPath("$.content[0].joyo").value(true))
				.andExpect(jsonPath("$.content[0].frequency").value(1))
				.andExpect(jsonPath("$.content[0].strokePaths").doesNotExist());
	}

	@Test
	void jouyouListHoldsOnlyJouyouKanjiAndSecondaryGradeListHoldsGrade8() throws Exception {
		mockMvc.perform(get(BASE + "/joyo"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].joyo", everyItem(is(true))))
				.andExpect(jsonPath("$.content[*].character", not(hasItem("㐆"))));
		mockMvc.perform(get(BASE + "/joyo-grade-8"))
				.andExpect(jsonPath("$.content[*].character", contains("猫")));
	}

	@Test
	void oldJlptListHoldsOnlyThatLevel() throws Exception {
		mockMvc.perform(get(BASE + "/old-jlpt-3"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("体")));
		mockMvc.perform(get(BASE + "/old-jlpt-4"))
				.andExpect(jsonPath("$.page.totalElements").value(8));
	}

	@Test
	void frequencyListIsOrderedMostFrequentFirstAndSkipsUnranked() throws Exception {
		mockMvc.perform(get(BASE + "/kanji-frequency"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("日"))
				.andExpect(jsonPath("$.content[1].character").value("本"))
				.andExpect(jsonPath("$.content[*].frequency", everyItem(notNullValue())))
				.andExpect(jsonPath("$.content[*].character", not(hasItem("㐆"))));
	}

	@Test
	void kanjiListPagesWithPageAndSize() throws Exception {
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("size", "2").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(2)))
				.andExpect(jsonPath("$.page.totalElements").value(5))
				.andExpect(jsonPath("$.page.number").value(1));
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("size", "101")).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("page", "-1")).andExpect(status().isBadRequest());
	}

	@Test
	void catalogueListsTheSubjectAndDialectLists() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(jsonPath("$[*].slug", hasItems("field-medicine", "dialect-kansai")))
				.andExpect(jsonPath("$[?(@.slug=='field-medicine')].kind").value("WORDS"));
	}

	@Test
	void medicineListHoldsOnlyWordsTaggedWithTheMedicineSubject() throws Exception {
		mockMvc.perform(get(BASE + "/field-medicine"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1016840)))
				.andExpect(jsonPath("$.content[0].tier").isString())
				.andExpect(jsonPath("$.content[0].common").value(true))
				.andExpect(jsonPath("$.page.totalElements").value(1));
	}

	@Test
	void kansaiListHoldsOnlyWordsTaggedWithTheKansaiDialect() throws Exception {
		mockMvc.perform(get(BASE + "/dialect-kansai"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1158880)))
				.andExpect(jsonPath("$.page.totalElements").value(1));
	}

	@Test
	void jlptN5ListIsNonEmptyAndHoldsOnlyLevel5Words() throws Exception {
		mockMvc.perform(get(BASE + "/jlpt-n5"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(8))
				.andExpect(jsonPath("$.content[*].entSeq",
						contains(1000420, 1158880, 1206730, 1206900, 1343950, 1358280, 1467640, 1579110)))
				.andExpect(jsonPath("$.content[0].tier").isString())
				.andExpect(jsonPath("$.content[0].common").isBoolean());
	}

	@Test
	void jlptListsExistForN4ToN1AndHoldOnlyTheirOwnLevel() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(jsonPath("$[*].slug", hasItems("jlpt-n5", "jlpt-n4", "jlpt-n3", "jlpt-n2", "jlpt-n1")))
				.andExpect(jsonPath("$[?(@.slug=='jlpt-n4')].kind").value("WORDS"));
		mockMvc.perform(get(BASE + "/jlpt-n3"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1582710)));
		mockMvc.perform(get(BASE + "/jlpt-n4"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1293780)));
		for (String slug : new String[] { "jlpt-n2", "jlpt-n1" }) {
			mockMvc.perform(get(BASE + "/" + slug))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.content", hasSize(0)));
		}
	}

	@Test
	void jlptListPagesWithPageAndSize() throws Exception {
		mockMvc.perform(get(BASE + "/jlpt-n5").param("size", "4").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(4)))
				.andExpect(jsonPath("$.page.number").value(1));
		mockMvc.perform(get(BASE + "/jlpt-n5").param("size", "101")).andExpect(status().isBadRequest());
	}
}
