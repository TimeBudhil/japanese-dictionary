package baddee.japanese_dictionary_services.names;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/** Checks R3.1 and R3.2 over HTTP against the seed data (D99). */
class NamesModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/names";

	@Test
	void entryReturnsWritingsReadingsTypesAndTranslations() throws Exception {
		mockMvc.perform(get(BASE + "/5543705"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.entSeq").value(5543705))
				.andExpect(jsonPath("$.kanji", contains("田中")))
				.andExpect(jsonPath("$.readings", contains("たなか")))
				.andExpect(jsonPath("$.nameTypes", contains("family or surname", "place name")))
				.andExpect(jsonPath("$.translations", contains("Tanaka")));
	}

	@Test
	void unknownEntryIsA404ProblemDetail() throws Exception {
		mockMvc.perform(get(BASE + "/999999999"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void kanjiQueryReturnsTheNameFirst() throws Exception {
		mockMvc.perform(get(BASE).param("q", "田中"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].entSeq").value(5543705));
	}

	@Test
	void readingQueryFindsTheName() throws Exception {
		mockMvc.perform(get(BASE).param("q", "たなか"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", hasItem(5543705)));
	}

	@Test
	void translationQueryFindsTheNameIgnoringCase() throws Exception {
		mockMvc.perform(get(BASE).param("q", "Tanaka"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", hasItem(5543705)));
	}

	// Batch id reads (D177): GET /api/v1/names?ids=, up to 100, in the requested order, retired included (D76).

	@Test
	void batchReadReturnsTheNamesInTheRequestedOrderAndOmitsUnknownIds() throws Exception {
		mockMvc.perform(get(BASE).param("ids", "5543705,999999999,5002725"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].entSeq", contains(5543705, 5002725)))
				.andExpect(jsonPath("$[0].kanji", contains("田中")));
	}

	@Test
	void batchReadReturnsARetiredName() throws Exception {
		try (java.sql.Connection c = java.sql.DriverManager.getConnection(postgres.getJdbcUrl(),
				postgres.getUsername(), postgres.getPassword()); java.sql.Statement st = c.createStatement()) {
			st.execute("insert into name_entry (ent_seq, kanji, readings, name_types, translations, retired_at)"
					+ " values (9999101, array['消名'], array['きえな'], array['given name or forename, gender not specified'],"
					+ " array['Kiena'], now()) on conflict do nothing");
		}
		mockMvc.perform(get(BASE).param("ids", "9999101"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].entSeq").value(9999101))
				.andExpect(jsonPath("$[0].kanji", contains("消名")));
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
