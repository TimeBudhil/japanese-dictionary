package baddee.japanese_dictionary_services.lists.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import baddee.japanese_dictionary_services.SecurityConfig;
import baddee.japanese_dictionary_services.lists.ListKind;
import baddee.japanese_dictionary_services.lists.ListSummary;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.lists.integration.ListsSecurityConfig;
import baddee.japanese_dictionary_services.vocabulary.MatchTier;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;

/** Controller tests (D93) with the real security chains and a mocked {@link ListsApi}. */
@WebMvcTest(ListsController.class)
@Import({ SecurityConfig.class, ListsSecurityConfig.class })
class ListsControllerTests {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private ListsApi lists;

	@Test
	void catalogueIsOpenAndListsSlugs() throws Exception {
		given(lists.catalogue()).willReturn(List.of(new ListSummary("slang", "Slang", ListKind.WORDS)));
		mvc.perform(get("/api/v1/lists"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].slug").value("slang"));
	}

	@Test
	void pageComesFromTheApi() throws Exception {
		given(lists.findPage(eq("slang"), any())).willReturn(Optional.of(new PageImpl<>(
				List.of(new VocabCandidate(1012840L, MatchTier.EXACT, true)), PageRequest.of(0, 20), 1)));
		mvc.perform(get("/api/v1/lists/slang"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].entSeq").value(1012840));
	}

	@Test
	void unknownSlugIs404() throws Exception {
		given(lists.findPage(eq("nope"), any())).willReturn(Optional.empty());
		mvc.perform(get("/api/v1/lists/nope")).andExpect(status().isNotFound());
	}

	@Test
	void sizeOutOfRangeIs400() throws Exception {
		mvc.perform(get("/api/v1/lists/slang").param("size", "0")).andExpect(status().isBadRequest());
	}

	@Test
	void writeIsMethodNotAllowed() throws Exception {
		mvc.perform(put("/api/v1/lists/slang")).andExpect(status().isMethodNotAllowed());
	}
}
