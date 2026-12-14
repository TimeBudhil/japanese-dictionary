package baddee.japanese_dictionary_services.normalization.services;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import baddee.japanese_dictionary_services.normalization.KanaConversion;
import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/** R5.1 through {@link NormalizationApi} only; no Spring context (D121). */
class RomajiToKanaTests {

	private final NormalizationApi api = new NormalizationService();

	@ParameterizedTest
	@CsvSource({
			"konnichiha, こんにちは",
			"kan'i, かんい",
			"kani, かに",
			"nyuu, にゅう",
			"konya, こんや",
			"gakkou, がっこう",
			"tōkyō, とうきょう",
			"toukyou, とうきょう",
			"Taberu, たべる",
			"TABERU, たべる",
			"sensei, せんせい",
			"matcha, まっちゃ",
			"kitte, きって",
			"zasshi, ざっし",
			"shinbun, しんぶん",
			"ōsaka, おうさか",
			"kāsan, かあさん",
			"shimbun, しんぶん",
			"sempai, せんぱい",
			"kampai, かんぱい",
			"ammari, あんまり",
			"samma, さんま",
	})
	void mainSpelling(String romaji, String kana) {
		assertThat(api.romajiToKana(romaji)).hasValueSatisfying(r -> assertThat(r.kana()).isEqualTo(kana));
	}

	@ParameterizedTest
	@CsvSource({
			"zu, ず, づ",
			"ji, じ, ぢ",
			"tookyoo, とおきょお, とうきょう",
			"tōkyō, とうきょう, とおきょお",
			"konya, こんや, こにゃ",
	})
	void alternatives(String romaji, String main, String alternative) {
		KanaConversion r = api.romajiToKana(romaji).orElseThrow();
		assertThat(r.kana()).isEqualTo(main);
		assertThat(r.alternatives()).contains(alternative).doesNotContain(main);
	}

	@Test
	void noAlternativesWhenSpellingIsUnambiguous() {
		assertThat(api.romajiToKana("taberu")).contains(new KanaConversion("たべる", List.of()));
	}

	/** One row per romaji table group, so a missing or wrong entry fails here (D104). */
	@ParameterizedTest
	@CsvSource({
			"aiueo, あいうえお",
			"kakikukeko, かきくけこ",
			"sashisuseso, さしすせそ",
			"tachitsuteto, たちつてと",
			"naninuneno, なにぬねの",
			"hahifuheho, はひふへほ",
			"mamimumemo, まみむめも",
			"yayuyo, やゆよ",
			"rarirurero, らりるれろ",
			"wawo, わを",
			"gagigugego, がぎぐげご",
			"zajizuzezo, ざじずぜぞ",
			"dadidudedo, だぢづでど",
			"babibubebo, ばびぶべぼ",
			"papipupepo, ぱぴぷぺぽ",
			"kyakyukyo, きゃきゅきょ",
			"shashusho, しゃしゅしょ",
			"chachucho, ちゃちゅちょ",
			"nya, にゃ",
			"nyu, にゅ",
			"nyo, にょ",
			"hyahyuhyo, ひゃひゅひょ",
			"myamyumyo, みゃみゅみょ",
			"ryaryuryo, りゃりゅりょ",
			"gyagyugyo, ぎゃぎゅぎょ",
			"jajujo, じゃじゅじょ",
			"byabyubyo, びゃびゅびょ",
			"pyapyupyo, ぴゃぴゅぴょ",
			"sya syu syo, しゃしゅしょ",
			"tya tyu tyo, ちゃちゅちょ",
			"si ti tu hu, しちつふ",
			"zi, じ",
			"jya jyu jyo, じゃじゅじょ",
			"fa fi fe fo, ふぁふぃふぇふぉ",
	})
	void tableRows(String romaji, String kana) {
		assertThat(api.romajiToKana(romaji.replace(" ", "")).orElseThrow().kana()).isEqualTo(kana);
	}

	@ParameterizedTest
	@ValueSource(strings = { "eat", "xyz", "", " ", "taberu!", "kon nichiha", "食べる", "tabe3", "kan'", "ttt", "t", "'a", "kyi" })
	void notConvertible(String text) {
		assertThat(api.romajiToKana(text)).isEmpty();
		assertThat(api.isRomaji(text)).isFalse();
	}

	@Test
	void isRomajiTrueForConvertible() {
		assertThat(api.isRomaji("taberu")).isTrue();
		assertThat(api.isRomaji("sake")).isTrue();
	}

	@Test
	void nullIsNotConvertible() {
		assertThat(api.romajiToKana(null)).isEmpty();
	}

}
