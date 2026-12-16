package baddee.japanese_dictionary_services.parsing.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import baddee.japanese_dictionary_services.SecurityConfig;
import baddee.japanese_dictionary_services.parsing.ParsedWord;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.integration.ParsingSecurityConfig;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;

/** Controller tests (D22) for {@code POST /api/v1/parse} (R35.1, D165); {@link ParsingApi} is mocked. */
@WebMvcTest(ParsingController.class)
@Import({ SecurityConfig.class, ParsingSecurityConfig.class })
class ParsingControllerTests {

	private static final String URL = "/api/v1/parse";
	private static final String ALLOWED_ORIGIN = "http://localhost:5173";

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private ParsingApi parsing;

	private static String body(String text) {
		return "{\"text\":\"" + text + "\"}";
	}

	@Test
	void returnsWordsInOrderWithEntSeqAndFurigana() throws Exception {
		given(parsing.parse("学生です")).willReturn(List.of(
				new ParsedWord("学生", "学生", "ガクセイ", 1206900L,
						List.of(new FuriganaSegment("学生", "がくせい"))),
				new ParsedWord("です", "です", "デス", null, List.of())));

		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("学生です")))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(2)))
			.andExpect(jsonPath("$[0].surface", is("学生")))
			.andExpect(jsonPath("$[0].entSeq", is(1206900)))
			.andExpect(jsonPath("$[0].furigana[0].reading", is("がくせい")))
			.andExpect(jsonPath("$[1].surface", is("です")))
			.andExpect(jsonPath("$[1].entSeq").doesNotExist());
	}

	@Test
	void acceptsTwoThousandCharacters() throws Exception {
		String text = "私".repeat(2000);
		given(parsing.parse(text)).willReturn(List.of());

		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body(text)))
			.andExpect(status().isOk());
	}

	@Test
	void blankTextIsAProblemDetail400() throws Exception {
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("  ")))
			.andExpect(status().isBadRequest())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
			.andExpect(jsonPath("$.status", is(400)));
		verifyNoInteractions(parsing);
	}

	@Test
	void malformedBodyIsAProblemDetail400() throws Exception {
		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content("not json"))
			.andExpect(status().isBadRequest())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void unexpectedFailureIsAProblemDetail500() throws Exception {
		given(parsing.parse("学生")).willThrow(new IllegalStateException("boom"));

		mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("学生")))
			.andExpect(status().isInternalServerError())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
			.andExpect(jsonPath("$.detail", is("An unexpected error occurred.")));
	}

	@Test
	void preflightAllowsPostAndContentType() throws Exception {
		mvc.perform(options(URL)
				.header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN)
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Content-Type"))
			.andExpect(status().isOk())
			.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ALLOWED_ORIGIN))
			.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS, containsString("POST")))
			.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS, containsString("Content-Type")));
	}

	@Test
	void preflightFromUnknownOriginIsRejected() throws Exception {
		mvc.perform(options(URL)
				.header(HttpHeaders.ORIGIN, "https://evil.example")
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
			.andExpect(status().isForbidden());
	}

	@Test
	void getIsNotSupported() throws Exception {
		mvc.perform(get(URL)).andExpect(status().isMethodNotAllowed());
	}
}
