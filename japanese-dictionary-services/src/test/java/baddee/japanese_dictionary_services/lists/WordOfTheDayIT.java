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
 * Checks R10.1 over HTTP against the seed data (D155). The seed has nine common words, so the
 * test dates are chosen to differ under the pick rule: SHA-256 of the ISO date, first 8 bytes
 * as an unsigned number, mod 9, over the common words by id. 2026-12-15 gives index 4
 * (1343950) and 2026-12-16 gives index 2 (1012840), worked out outside the code.
 */
class WordOfTheDayIT extends IntegrationTest {

	private static final String URL = "/api/v1/lists/word-of-the-day";

	@Autowired
	private SettableClock clock;

	@Test
	void twoCallsOnTheSameDateReturnTheSameEntry() throws Exception {
		clock.set("2026-12-15T00:00:00Z");
		mockMvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$.entSeq").value(1343950));
		clock.set("2026-12-15T23:59:59Z");
		mockMvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$.entSeq").value(1343950));
	}

	@Test
	void theNextUtcDateReturnsADifferentEntry() throws Exception {
		clock.set("2026-12-15T23:59:59Z");
		mockMvc.perform(get(URL)).andExpect(jsonPath("$.entSeq").value(1343950));
		clock.set("2026-12-16T00:00:00Z");
		mockMvc.perform(get(URL)).andExpect(jsonPath("$.entSeq").value(1012840));
	}

	@Test
	void theWordIsCommon() throws Exception {
		clock.set("2026-12-16T12:00:00Z");
		mockMvc.perform(get(URL))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.common").value(true))
				.andExpect(jsonPath("$.tier").isString());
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
