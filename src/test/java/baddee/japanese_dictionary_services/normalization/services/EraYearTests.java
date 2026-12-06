package baddee.japanese_dictionary_services.normalization.services;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import baddee.japanese_dictionary_services.normalization.EraYear;
import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/** R5.2 through {@link NormalizationApi} only; no Spring context (D121). */
class EraYearTests {

	private final NormalizationApi api = new NormalizationService();

	@ParameterizedTest
	@CsvSource({
			"令和7年, 2025",
			"令和元年, 2019",
			"平成元年, 1989",
			"平成31年, 2019",
			"昭和64年, 1989",
			"昭和元年, 1926",
			"大正元年, 1912",
			"大正15年, 1926",
			"明治元年, 1868",
			"明治45年, 1912",
			"令和七年, 2025",
			"令和７年, 2025",
			"平成三十一年, 2019",
			"昭和六十四年, 1989",
	})
	void eraYearToGregorian(String text, int year) {
		assertThat(api.eraYearToGregorian(text)).hasValue(year);
	}

	@ParameterizedTest
	@ValueSource(strings = { "平成40年", "令和0年", "昭和65年", "明治46年", "江戸元年", "慶応3年", "令和", "7年", "令和7", "令和-1年", "", "令和七年x", "平成四十年", "令和〇年" })
	void impossibleEraYearIsRejected(String text) {
		assertThat(api.eraYearToGregorian(text)).isEmpty();
	}

	@ParameterizedTest
	@CsvSource({
			"2025, 令和7年",
			"2000, 平成12年",
			"1970, 昭和45年",
			"1868, 明治元年",
			"1900, 明治33年",
	})
	void gregorianToOneEraYear(int year, String expected) {
		assertThat(api.gregorianToEraYears(year)).extracting(EraYear::text).containsExactly(expected);
	}

	@ParameterizedTest
	@CsvSource({
			"1989, 昭和64年, 平成元年",
			"2019, 平成31年, 令和元年",
			"1926, 大正15年, 昭和元年",
			"1912, 明治45年, 大正元年",
	})
	void eraChangeYearGivesBothReadings(int year, String older, String newer) {
		assertThat(api.gregorianToEraYears(year)).extracting(EraYear::text).containsExactly(older, newer);
	}

	@ParameterizedTest
	@ValueSource(ints = { 1867, 1000, 0, -5 })
	void yearBeforeMeijiIsRejected(int year) {
		assertThat(api.gregorianToEraYears(year)).isEqualTo(List.of());
	}

}
