package baddee.japanese_dictionary_services.lists.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalToIgnoringCase;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import baddee.japanese_dictionary_services.SecurityConfig;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.lists.integration.ListsSecurityConfig;

/** Controller tests (D93) for {@code POST /api/v1/lists/export} (R18.2, D171); {@link ListsApi} is mocked. */
@WebMvcTest(ListsController.class)
@Import({ SecurityConfig.class, ListsSecurityConfig.class })
class ListsExportControllerTests {

	private static final String URL = "/api/v1/lists/export";
	private static final String ALLOWED_ORIGIN = "http://localhost:5173";
	private static final String BODY = """
			{"format":"csv","entries":[{"type":"vocabulary","id":"1358280"}],
			 "fields":{"vocabulary":["word","meanings"]}}""";

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private ListsApi lists;

	@Test
	void returnsTheFileAsAnAttachmentWithTheFormatsContentType() throws Exception {
		given(lists.export(any())).willReturn("﻿type,id\r\n".getBytes(StandardCharsets.UTF_8));
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(BODY))
				.andExpect(status().isOk())
				.andExpect(header().string(HttpHeaders.CONTENT_TYPE, containsString("text/csv")))
				.andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("list.csv")))
				.andExpect(content().bytes("﻿type,id\r\n".getBytes(StandardCharsets.UTF_8)));
	}

	@Test
	void tsvIsServedAsTabSeparatedValues() throws Exception {
		given(lists.export(any())).willReturn(new byte[0]);
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON)
				.content(BODY.replace("\"csv\"", "\"tsv\"")))
				.andExpect(status().isOk())
				.andExpect(header().string(HttpHeaders.CONTENT_TYPE, containsString("text/tab-separated-values")))
				.andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("list.tsv")));
	}

	@Test
	void moreThanFiftyThousandIdsIsAProblemDetail400() throws Exception {
		String entries = IntStream.rangeClosed(1, 50_001)
				.mapToObj(i -> "{\"type\":\"vocabulary\",\"id\":\"" + i + "\"}")
				.collect(Collectors.joining(","));
		String body = "{\"format\":\"csv\",\"entries\":[" + entries + "],\"fields\":{\"vocabulary\":[\"word\"]}}";
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status", is(400)));
		verifyNoInteractions(lists);
	}

	@Test
	void anApkgRequestReturnsADeckAttachmentAndPassesTheBackFieldsOn() throws Exception {
		given(lists.export(any())).willReturn(new byte[] { 'P', 'K' });
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content("""
				{"format":"apkg","entries":[{"type":"vocabulary","id":"1358280"}],
				 "fields":{"vocabulary":["word","meanings"]},"backFields":{"vocabulary":["meanings"]}}"""))
				.andExpect(status().isOk())
				.andExpect(header().string(HttpHeaders.CONTENT_TYPE, containsString("application/apkg")))
				.andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("list.apkg")))
				.andExpect(content().bytes(new byte[] { 'P', 'K' }));
		org.mockito.ArgumentCaptor<baddee.japanese_dictionary_services.lists.ExportRequest> sent =
				org.mockito.ArgumentCaptor.forClass(baddee.japanese_dictionary_services.lists.ExportRequest.class);
		org.mockito.Mockito.verify(lists).export(sent.capture());
		org.assertj.core.api.Assertions.assertThat(sent.getValue().backFields())
				.containsEntry(baddee.japanese_dictionary_services.lists.EntryType.VOCABULARY, java.util.List.of("meanings"));
	}

	@Test
	void anUnknownFormatOrEntryTypeIsAProblemDetail400() throws Exception {
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(BODY.replace("\"csv\"", "\"xlsx\"")))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON)
				.content(BODY.replace("\"vocabulary\",\"id\"", "\"radical\",\"id\"")))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
		verifyNoInteractions(lists);
	}

	@Test
	void aMissingFieldsObjectIsA400() throws Exception {
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON)
				.content("{\"format\":\"csv\",\"entries\":[]}"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void aBrowserPostFromTheAppOriginPassesCorsAndNeedsNoCsrfToken() throws Exception {
		given(lists.export(any())).willReturn(new byte[0]);
		mvc.perform(options(URL).header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN)
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "content-type"))
				.andExpect(status().isOk())
				.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ALLOWED_ORIGIN))
				.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS, equalToIgnoringCase("content-type")));
		mvc.perform(post(URL).header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN).contentType(MediaType.APPLICATION_JSON)
				.content(BODY))
				.andExpect(status().isOk())
				.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ALLOWED_ORIGIN))
				.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, containsString("Content-Disposition")));
	}
}
