package baddee.japanese_dictionary_services.parsing.services;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import baddee.japanese_dictionary_services.normalization.NormalizationApi;
import baddee.japanese_dictionary_services.normalization.services.NormalizationService;
import baddee.japanese_dictionary_services.parsing.Deinflection;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.WordClass;

/**
 * R6.2, task 06: する, 来る, i- and na-adjectives, volitional, imperative, ば and たら conditionals and
 * ている/てる, through {@link ParsingApi} only; no Spring context (D121).
 */
class DeinflectionIrregularAndAdjectiveTests {

	// The concrete service is built directly because tests run without Spring (D121); the field type stays the API.
	private final NormalizationApi normalization = new NormalizationService();
	private final ParsingApi api = new ParsingService(normalization, org.mockito.Mockito.mock(baddee.japanese_dictionary_services.vocabulary.VocabularyApi.class));

	@ParameterizedTest
	@CsvSource({
			// する and 来る, kanji and kana
			"しなかった, する, negative+past, VS_I",
			"勉強しなかった, 勉強する, negative+past, VS_I",
			"こなかった, くる, negative+past, VK",
			"来なかった, 来る, negative+past, VK",
			"して, する, te, VS_I",
			"します, する, polite, VS_I",
			"したい, する, tai, VS_I",
			"できる, する, potential, VS_I",
			"される, する, passive, VS_I",
			"させる, する, causative, VS_I",
			"させられる, する, causative-passive, VS_I",
			"しよう, する, volitional, VS_I",
			"しろ, する, imperative, VS_I",
			"せよ, する, imperative, VS_I",
			"すれば, する, conditional-ba, VS_I",
			"したら, する, conditional-tara, VS_I",
			"している, する, progressive, VS_I",
			"してる, する, progressive, VS_I",
			"来て, 来る, te, VK",
			"来ます, 来る, polite, VK",
			"来たい, 来る, tai, VK",
			"来られる, 来る, potential, VK",
			"来られる, 来る, passive, VK",
			"来させる, 来る, causative, VK",
			"来よう, 来る, volitional, VK",
			"来い, 来る, imperative, VK",
			"来れば, 来る, conditional-ba, VK",
			"来たら, 来る, conditional-tara, VK",
			"来ている, 来る, progressive, VK",
			"来てる, 来る, progressive, VK",
			"きて, くる, te, VK",
			"きました, くる, polite+past, VK",
			"こられない, くる, passive+negative, VK",
			"こさせられた, くる, causative-passive+past, VK",
			"こよう, くる, volitional, VK",
			"こい, くる, imperative, VK",
			"くれば, くる, conditional-ba, VK",
			"きたら, くる, conditional-tara, VK",
			"きてる, くる, progressive, VK",
			// i-adjectives
			"高くなかった, 高い, negative+past, ADJ_I",
			"高かった, 高い, past, ADJ_I",
			"高くない, 高い, negative, ADJ_I",
			"高くて, 高い, te, ADJ_I",
			"高ければ, 高い, conditional-ba, ADJ_I",
			"高かったら, 高い, conditional-tara, ADJ_I",
			"高くなければ, 高い, negative+conditional-ba, ADJ_I",
			// na-adjectives
			"静かだった, 静か, past, ADJ_NA",
			"静かじゃない, 静か, negative, ADJ_NA",
			"静かではない, 静か, negative, ADJ_NA",
			"静かじゃなかった, 静か, negative+past, ADJ_NA",
			"静かではなかった, 静か, negative+past, ADJ_NA",
			"静かで, 静か, te, ADJ_NA",
			"静かだったら, 静か, conditional-tara, ADJ_NA",
			// ichidan
			"食べよう, 食べる, volitional, ICHIDAN",
			"食べろ, 食べる, imperative, ICHIDAN",
			"食べよ, 食べる, imperative, ICHIDAN",
			"食べれば, 食べる, conditional-ba, ICHIDAN",
			"食べたら, 食べる, conditional-tara, ICHIDAN",
			"食べている, 食べる, progressive, ICHIDAN",
			"食べてる, 食べる, progressive, ICHIDAN",
			"食べていなかった, 食べる, progressive+negative+past, ICHIDAN",
			"食べなければ, 食べる, negative+conditional-ba, ICHIDAN",
			"食べていました, 食べる, progressive+polite+past, ICHIDAN",
			// godan, one per class
			"買おう, 買う, volitional, GODAN_U",
			"買え, 買う, imperative, GODAN_U",
			"買えば, 買う, conditional-ba, GODAN_U",
			"買ったら, 買う, conditional-tara, GODAN_U",
			"買っている, 買う, progressive, GODAN_U",
			"行こう, 行く, volitional, GODAN_K",
			"行こう, 行く, volitional, GODAN_K_IKU",
			"行けば, 行く, conditional-ba, GODAN_K",
			"行ったら, 行く, conditional-tara, GODAN_K_IKU",
			"行っている, 行く, progressive, GODAN_K_IKU",
			"書いてる, 書く, progressive, GODAN_K",
			"書いたら, 書く, conditional-tara, GODAN_K",
			"泳ごう, 泳ぐ, volitional, GODAN_G",
			"泳げ, 泳ぐ, imperative, GODAN_G",
			"泳いでいる, 泳ぐ, progressive, GODAN_G",
			"話そう, 話す, volitional, GODAN_S",
			"話せば, 話す, conditional-ba, GODAN_S",
			"話したら, 話す, conditional-tara, GODAN_S",
			"話している, 話す, progressive, GODAN_S",
			"待とう, 待つ, volitional, GODAN_T",
			"待て, 待つ, imperative, GODAN_T",
			"待ってる, 待つ, progressive, GODAN_T",
			"死のう, 死ぬ, volitional, GODAN_N",
			"死ねば, 死ぬ, conditional-ba, GODAN_N",
			"死んだら, 死ぬ, conditional-tara, GODAN_N",
			"遊ぼう, 遊ぶ, volitional, GODAN_B",
			"遊べ, 遊ぶ, imperative, GODAN_B",
			"遊んでいる, 遊ぶ, progressive, GODAN_B",
			"飲もう, 飲む, volitional, GODAN_M",
			"飲めば, 飲む, conditional-ba, GODAN_M",
			"飲んでる, 飲む, progressive, GODAN_M",
			"帰ろう, 帰る, volitional, GODAN_R",
			"帰れ, 帰る, imperative, GODAN_R",
			"帰れば, 帰る, conditional-ba, GODAN_R",
			"帰ったら, 帰る, conditional-tara, GODAN_R",
			"帰っている, 帰る, progressive, GODAN_R",
	})
	void candidateIsListed(String word, String dictionaryForm, String chain, WordClass wordClass) {
		List<String> expected = List.of(chain.split("\\+"));
		assertThat(api.deinflect(word)).as(word).contains(new Deinflection(dictionaryForm, expected, wordClass));
	}

	@Test
	void newWordClassesCarryJmdictTags() {
		assertThat(WordClass.VS_I.posTag()).isEqualTo("vs-i");
		assertThat(WordClass.VK.posTag()).isEqualTo("vk");
		assertThat(WordClass.ADJ_NA.posTag()).isEqualTo("adj-na");
	}

	@Test
	void chainsStayWithinFiveSteps() {
		assertThat(api.deinflect("しさせられたくなかった"))
				.allSatisfy(d -> assertThat(d.chain().size()).isLessThanOrEqualTo(5));
	}

}
