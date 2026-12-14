package baddee.japanese_dictionary_services.kanji.services;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import baddee.japanese_dictionary_services.normalization.KanaConversion;
import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/** Plain unit tests of how a kanji search query is split into match terms (D113). */
class KanjiQueryTermsTests {

	/** Only the romaji conversion is used; neko is the one romaji word these tests need. */
	private static final NormalizationApi NORMALIZATION = new StubNormalization();

	@Test
	void englishWordIsAMeaningTermOnly() {
		KanjiQueryTerms terms = KanjiQueryTerms.of("Cat", NORMALIZATION);

		assertThat(terms.meaning()).isEqualTo("cat");
		assertThat(terms.readings()).isEmpty();
		assertThat(terms.characters()).isEmpty();
	}

	@Test
	void hiraganaQueryMatchesReadingsInBothKanaScripts() {
		KanjiQueryTerms terms = KanjiQueryTerms.of("ねこ", NORMALIZATION);

		assertThat(terms.readings()).containsExactlyInAnyOrder("ねこ", "ネコ");
	}

	@Test
	void katakanaQueryAlsoMatchesHiraganaReadings() {
		assertThat(KanjiQueryTerms.of("ビョウ", NORMALIZATION).readings())
				.containsExactlyInAnyOrder("ビョウ", "びょう");
	}

	@Test
	void romajiIsConvertedThroughNormalizationAndKeptAsMeaningToo() {
		KanjiQueryTerms terms = KanjiQueryTerms.of("neko", NORMALIZATION);

		assertThat(terms.readings()).containsExactlyInAnyOrder("ねこ", "ネコ");
		assertThat(terms.meaning()).isEqualTo("neko");
	}

	@Test
	void kanjiCharactersInTheQueryAreCollectedOnce() {
		KanjiQueryTerms terms = KanjiQueryTerms.of("日本語日", NORMALIZATION);

		assertThat(terms.characters()).containsExactlyInAnyOrder("日", "本", "語");
		assertThat(terms.readings()).isEmpty();
	}

	@Test
	void prefixPatternEscapesLikeWildcards() {
		assertThat(KanjiQueryTerms.of("50%_a\\", NORMALIZATION).meaningPrefixPattern())
				.isEqualTo("50\\%\\_a\\\\%");
	}

	private static final class StubNormalization implements NormalizationApi {
		@Override
		public Optional<KanaConversion> romajiToKana(String text) {
			return text.equals("neko") ? Optional.of(new KanaConversion("ねこ", List.of())) : Optional.empty();
		}

		@Override
		public Optional<Integer> eraYearToGregorian(String text) {
			return Optional.empty();
		}

		@Override
		public List<baddee.japanese_dictionary_services.normalization.EraYear> gregorianToEraYears(int year) {
			return List.of();
		}

		@Override
		public Optional<Long> kanjiToNumber(String text) {
			return Optional.empty();
		}

		@Override
		public Optional<String> numberToKanji(String digits) {
			return Optional.empty();
		}
	}
}
