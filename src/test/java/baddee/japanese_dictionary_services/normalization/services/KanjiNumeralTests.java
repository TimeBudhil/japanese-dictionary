package baddee.japanese_dictionary_services.normalization.services;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Optional;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/** R5.3 through {@link NormalizationApi} only; no Spring context (D121). */
class KanjiNumeralTests {

	private final NormalizationApi api = new NormalizationService();

	@ParameterizedTest
	@CsvSource({
			"二千二十五, 2025",
			"三億, 300000000",
			"2万5千, 25000",
			"二〇二五, 2025",
			"2025, 2025",
			"一兆, 1000000000000",
			"十万, 100000",
			"千, 1000",
			"十, 10",
			"〇, 0",
			"一万二千三百四十五, 12345",
			"千万, 10000000",
			"一億二千万, 120000000",
			"12万, 120000",
			"三兆五千億, 3500000000000",
			"九千九百九十九兆九千九百九十九億九千九百九十九万九千九百九十九, 9999999999999999",
			"二〇〇, 200",
	})
	void kanjiToNumber(String text, long expected) {
		assertThat(api.kanjiToNumber(text)).contains(expected);
	}

	@ParameterizedTest
	@CsvSource({
			"2025, 二千二十五",
			"300000000, 三億",
			"25000, 二万五千",
			"1000000000000, 一兆",
			"100000, 十万",
			"1000, 千",
			"10, 十",
			"11, 十一",
			"0, 〇",
			"10000, 一万",
			"10000000, 千万",
			"120000000, 一億二千万",
			"9999999999999999, 九千九百九十九兆九千九百九十九億九千九百九十九万九千九百九十九",
	})
	void numberToKanji(String digits, String expected) {
		assertThat(api.numberToKanji(digits)).contains(expected);
	}

	@ParameterizedTest
	@ValueSource(strings = { "1.5", "千千", "三分の一", "", " ", "万", "一万万", "十千", "一億一兆", "二万二万", "abc", "-5", "二十.五", "1/2", "１．５" })
	void kanjiToNumberRejects(String text) {
		assertThat(api.kanjiToNumber(text)).isEqualTo(Optional.empty());
	}

	@ParameterizedTest
	@ValueSource(strings = { "1.5", "1/2", "-5", "", "abc", "三億", "10000000000000000" })
	void numberToKanjiRejects(String digits) {
		assertThat(api.numberToKanji(digits)).isEqualTo(Optional.empty());
	}

}
