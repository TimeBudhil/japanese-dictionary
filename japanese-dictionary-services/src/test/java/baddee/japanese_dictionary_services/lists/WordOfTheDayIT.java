package baddee.japanese_dictionary_services.lists;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/**
 * Checks R10.1 over HTTP against the seed data (D155). The seed has twelve common words, so the
 * test dates are chosen to differ under the pick rule: SHA-256 of the ISO date, first 8 bytes
 * as an unsigned number, mod 12, over the common words by id. 2026-12-15 gives index 10
 * (1579110) and 2026-12-16 gives index 11 (1582710), worked out outside the code.
 */
class WordOfTheDayIT extends IntegrationTest {

	private static final String URL = "/api/v1/lists/word-of-the-day";

	@Autowired
	private SettableClock clock;

	@Test
	void twoCallsOnTheSameDateReturnTheSameEntry() throws Exception {
		clock.set("2026-12-15T00:00:00Z");
		mockMvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$.entSeq").value(1012840));
		clock.set("2026-12-15T23:59:59Z");
		mockMvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$.entSeq").value(1012840));
	}

	@Test
	void theNextUtcDateReturnsADifferentEntry() throws Exception {
		clock.set("2026-12-15T23:59:59Z");
		mockMvc.perform(get(URL)).andExpect(jsonPath("$.entSeq").value(1012840));
		clock.set("2026-12-16T00:00:00Z");
		mockMvc.perform(get(URL)).andExpect(jsonPath("$.entSeq").value(1467640));
	}

	@Test
	void theWordIsCommon() throws Exception {
		clock.set("2026-12-16T12:00:00Z");
		mockMvc.perform(get(URL))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.common").value(true))
				.andExpect(jsonPath("$.tier").isString());
	}

	/**
	 * Retires one common seed word the way the updater does (row marked with retired_at, search
	 * document deleted, D76/D131), then checks that over enough dates to hit every index it is never
	 * picked and every pick is common. The word is put back afterwards: the data is shared.
	 */
	@Test
	void aRetiredWordIsNeverReturned() throws Exception {
		long retired = 1343950;
		java.net.http.HttpClient http = java.net.http.HttpClient.newHttpClient();
		java.net.URI doc = java.net.URI.create(elasticsearchUrl() + "/vocab/_doc/" + retired);
		String source = new com.fasterxml.jackson.databind.ObjectMapper()
				.readTree(http.send(java.net.http.HttpRequest.newBuilder(doc).GET().build(),
						java.net.http.HttpResponse.BodyHandlers.ofString()).body()).get("_source").toString();
		try (java.sql.Connection db = java.sql.DriverManager.getConnection(postgres.getJdbcUrl(),
				"dictionary_owner", "dictionary_owner")) {
			db.createStatement().executeUpdate("update vocab_entry set retired_at = now() where ent_seq = " + retired);
			http.send(java.net.http.HttpRequest.newBuilder(java.net.URI.create(doc + "?refresh=true")).DELETE().build(),
					java.net.http.HttpResponse.BodyHandlers.ofString());
			try {
				java.util.Set<Long> seen = new java.util.HashSet<>();
				java.time.LocalDate day = java.time.LocalDate.of(2026, 1, 1);
				for (int i = 0; i < 400; i++, day = day.plusDays(1)) {
					clock.set(day + "T12:00:00Z");
					String body = mockMvc.perform(get(URL)).andExpect(status().isOk())
							.andExpect(jsonPath("$.common").value(true)).andReturn().getResponse().getContentAsString();
					long id = new com.fasterxml.jackson.databind.ObjectMapper().readTree(body).get("entSeq").asLong();
					org.junit.jupiter.api.Assertions.assertNotEquals(retired, id, "retired word returned on " + day);
					seen.add(id);
				}
				// Thirteen active common words are left; 400 dates reach all of them.
				org.junit.jupiter.api.Assertions.assertEquals(13, seen.size());
			}
			finally {
				db.createStatement().executeUpdate("update vocab_entry set retired_at = null where ent_seq = " + retired);
				http.send(java.net.http.HttpRequest.newBuilder(java.net.URI.create(doc + "?refresh=true"))
						.header("Content-Type", "application/json")
						.PUT(java.net.http.HttpRequest.BodyPublishers.ofString(source)).build(),
						java.net.http.HttpResponse.BodyHandlers.ofString());
			}
		}
	}

	/** A clock the test can move; replaces the system clock for this class only. */
	static class SettableClock extends Clock {
		private volatile Instant now = Instant.parse("2026-12-15T00:00:00Z");

		void set(String instant) {
			now = Instant.parse(instant);
		}

		@Override
		public ZoneId getZone() {
			return ZoneOffset.UTC;
		}

		@Override
		public Clock withZone(ZoneId zone) {
			return this;
		}

		@Override
		public Instant instant() {
			return now;
		}
	}

	@TestConfiguration
	static class ClockConfig {
		@Bean
		@Primary
		SettableClock settableClock() {
			return new SettableClock();
		}
	}
}
