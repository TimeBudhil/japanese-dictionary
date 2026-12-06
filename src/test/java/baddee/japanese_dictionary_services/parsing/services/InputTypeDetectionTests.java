package baddee.japanese_dictionary_services.parsing.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import baddee.japanese_dictionary_services.normalization.services.NormalizationService;
import baddee.japanese_dictionary_services.parsing.InputType;
import baddee.japanese_dictionary_services.parsing.ParsingApi;

/** R6.1 through {@link ParsingApi} only; no Spring context (D121). */
class InputTypeDetectionTests {

	private final ParsingApi api = new ParsingService(new NormalizationService());

	@ParameterizedTest
	@CsvSource({
			"eat, ENGLISH",
			"xyz, ENGLISH",
			"taberu, ROMAJI",
			"sake, ROMAJI",
			"Taberu, ROMAJI",
			"'\"sake\"', ENGLISH",
			"'  \"taberu\"  ', ENGLISH",
			"食べる, JAPANESE",
			"たべる, JAPANESE",
			"タベル, JAPANESE",
			"日本, JAPANESE",
			"食べるto, JAPANESE",
			"to食べる, JAPANESE",
			"'\"食べる\"', JAPANESE"
	})
	void detectsInputType(String input, InputType expected) {
		assertThat(api.detectInputType(input)).isEqualTo(expected);
	}

	@ParameterizedTest
	@ValueSource(strings = { "", " ", "\t\n", "　" })
	void rejectsBlankInput(String input) {
		assertThatThrownBy(() -> api.detectInputType(input)).isInstanceOf(IllegalArgumentException.class);
	}

	@org.junit.jupiter.api.Test
	void rejectsNull() {
		assertThatThrownBy(() -> api.detectInputType(null)).isInstanceOf(IllegalArgumentException.class);
	}

}
