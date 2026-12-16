package baddee.japanese_dictionary_services.lists.controller;

import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import baddee.japanese_dictionary_services.SecurityConfig;
import baddee.japanese_dictionary_services.lists.ImportedRow;
import baddee.japanese_dictionary_services.lists.ImportedRows;
import baddee.japanese_dictionary_services.lists.InvalidImportException;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.lists.integration.ListsSecurityConfig;

/** Controller tests (D93) for {@code POST /api/v1/lists/import} (R19.1, D171); {@link ListsApi} is mocked. */
@WebMvcTest(ListsController.class)
@Import({ SecurityConfig.class, ListsSecurityConfig.class })
class ListsImportControllerTests {

	private static final String URL = "/api/v1/lists/import";

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private ListsApi lists;

	@Test
	void returnsTheRowsOfTheUploadedFile() throws Exception {
		given(lists.importFile(eq("w.csv"), any())).willReturn(
				new ImportedRows(List.of(), List.of(new ImportedRow(1, List.of("食べる", "to eat")))));
		mvc.perform(multipart(URL).file(new MockMultipartFile("file", "w.csv", "text/csv", "x".getBytes())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.rows[0].line", is(1)))
				.andExpect(jsonPath("$.rows[0].cells[0]", is("食べる")))
				.andExpect(jsonPath("$.header.length()", is(0)));
	}

	@Test
	void aMalformedFileIsAProblemDetail400() throws Exception {
		given(lists.importFile(any(), any())).willThrow(new InvalidImportException("bad quote"));
		mvc.perform(multipart(URL).file(new MockMultipartFile("file", "w.csv", "text/csv", "x".getBytes())))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.detail", is("bad quote")));
	}

	@Test
	void aRequestWithoutAFileIsA400() throws Exception {
		mvc.perform(multipart(URL)).andExpect(status().isBadRequest());
	}

	@Test
	void corsAllowsThePostFromTheWebApp() throws Exception {
		mvc.perform(options(URL).header("Origin", "http://localhost:5173")
				.header("Access-Control-Request-Method", "POST"))
				.andExpect(status().isOk())
				.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
	}
}
