package baddee.japanese_dictionary_services.parsing.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import baddee.japanese_dictionary_services.normalization.NormalizationApi;
import baddee.japanese_dictionary_services.normalization.services.NormalizationService;
import baddee.japanese_dictionary_services.parsing.Deinflection;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.WordClass;

/** R6.2 (godan and ichidan core) through {@link ParsingApi} only; no Spring context (D121). */
class DeinflectionVerbCoreTests {

	// The concrete service is built directly because tests run without Spring (D121); the field type stays the API.
	private final NormalizationApi normalization = new NormalizationService();
	private final ParsingApi api = new ParsingService(normalization, org.mockito.Mockito.mock(baddee.japanese_dictionary_services.vocabulary.VocabularyApi.class));

	private boolean has(String word, String dictionaryForm, String chain, WordClass wordClass) {
		List<String> expected = chain.isEmpty() ? List.of() : List.of(chain.split("\\+"));
		return api.deinflect(word).contains(new Deinflection(dictionaryForm, expected, wordClass));
	}

	@ParameterizedTest
	@CsvSource({
			"食べられなかった, 食べる, potential+negative+past, ICHIDAN",
			"食べられなかった, 食べる, passive+negative+past, ICHIDAN",
			"行かせられたくない, 行く, causative-passive+tai+negative, GODAN_K",
			"行かせられたくない, 行く, causative-passive+tai+negative, GODAN_K_IKU",
			"たべなかった, たべる, negative+past, ICHIDAN",
			"食べさせられた, 食べる, causative-passive+past, ICHIDAN",
			"食べさせた, 食べる, causative+past, ICHIDAN",
			"食べません, 食べる, polite+negative, ICHIDAN",
			"食べませんでした, 食べる, polite+negative+past, ICHIDAN",
			"食べて, 食べる, te, ICHIDAN",
			"書いた, 書く, past, GODAN_K",
			"行った, 行く, past, GODAN_K_IKU",
			"買わなかった, 買う, negative+past, GODAN_U",
			"飲んで, 飲む, te, GODAN_M",
			"話します, 話す, polite, GODAN_S",
			"泳いだ, 泳ぐ, past, GODAN_G",
			"待たれる, 待つ, passive, GODAN_T",
			"書ける, 書く, potential, GODAN_K",
			"読まされた, 読む, causative-passive+past, GODAN_M",
			"帰りたかった, 帰る, tai+past, GODAN_R",
			"死なせる, 死ぬ, causative, GODAN_N",
			"遊ばれない, 遊ぶ, passive+negative, GODAN_B",
			"食べる, 食べる, '', UNSPECIFIED",
			"食べたい, 食べる, tai, ICHIDAN",
	})
	void candidateIsListed(String word, String dictionaryForm, String chain, WordClass wordClass) {
		assertThat(has(word, dictionaryForm, chain, wordClass)).as(word).isTrue();
	}

	@ParameterizedTest
	@CsvSource({ "食べる", "たべなかった", "食べられなかった", "行かせられたくない", "食べませんでした" })
	void inputComesFirstAndChainsAreShortestFirst(String word) {
		List<Deinflection> result = api.deinflect(word);
		assertThat(result.get(0)).isEqualTo(new Deinflection(word, List.of(), WordClass.UNSPECIFIED));
		List<Integer> sizes = result.stream().map(d -> d.chain().size()).toList();
		assertThat(sizes).isSorted();
	}

	@Test
	void noChainIsLongerThanFiveSteps() {
		// causative + causative-passive + passive + polite + negative + past would be 6 steps
		List<Deinflection> result = api.deinflect("食べさせさせられられませんでした");
		assertThat(result).allSatisfy(d -> assertThat(d.chain().size()).isLessThanOrEqualTo(5));
		assertThat(result).anySatisfy(d -> assertThat(d.chain()).hasSize(5));
		assertThat(has("食べさせられたくなかった", "食べる", "causative-passive+tai+negative+past", WordClass.ICHIDAN))
				.isTrue();
	}

	@Test
	void blankInputIsRejected() {
		assertThatThrownBy(() -> api.deinflect("  ")).isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void wordClassesCarryJmdictTags() {
		assertThat(WordClass.ICHIDAN.posTag()).isEqualTo("v1");
		assertThat(WordClass.GODAN_K_IKU.posTag()).isEqualTo("v5k-s");
	}

}
