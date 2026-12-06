package baddee.japanese_dictionary_services.parsing.services;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import baddee.japanese_dictionary_services.normalization.services.NormalizationService;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.Word;

/** R6.3 sentence splitting through {@link ParsingApi} only; no Spring context (D121). */
class SentenceSplittingTests {

	private final ParsingApi api = new ParsingService(new NormalizationService());

	@ParameterizedTest
	@CsvSource(delimiter = '|', value = {
			"私は学生です|私 は 学生 です",
			"食べました|食べました",
			"食べられなかった|食べられなかった",
			"行きたくない|行きたくない",
			"食べて寝る|食べて 寝る",
			"私は学生です。|私 は 学生 です",
			"今日、天気がいい！|今日 天気 が いい",
			"猫 が 好き|猫 が 好き"
	})
	void splitsIntoMergedWords(String sentence, String expectedSurfaces) {
		List<String> surfaces = api.splitSentence(sentence).stream().map(Word::surface).toList();
		assertThat(surfaces).containsExactly(expectedSurfaces.split(" "));
	}

	@ParameterizedTest
	@CsvSource({
			"食べました, 食べる, タベマシタ",
			"食べられなかった, 食べる, タベラレナカッタ",
			"行きたくない, 行く, イキタクナイ",
			"学生, 学生, ガクセイ"
	})
	void wordCarriesDictionaryFormAndReading(String sentence, String dictionaryForm, String reading) {
		List<Word> words = api.splitSentence(sentence);
		assertThat(words).containsExactly(new Word(sentence, dictionaryForm, reading));
	}

	@ParameterizedTest
	@ValueSource(strings = { "", "   ", "。", "、。！", "。 、" })
	void emptyOrPunctuationOnlyGivesNoWords(String sentence) {
		assertThat(api.splitSentence(sentence)).isEmpty();
	}

	@org.junit.jupiter.api.Test
	void nullGivesNoWords() {
		assertThat(api.splitSentence(null)).isEmpty();
	}

}
