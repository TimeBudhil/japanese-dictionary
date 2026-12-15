package baddee.japanese_dictionary_services.normalization.services;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * The romaji syllable table (D104): romaji chunk to its hiragana options, main spelling first.
 * Lone {@code n}, doubled consonants and long vowels are rules in {@link RomajiConverter}.
 */
final class RomajiTable {

	private static final String ROWS = """
			a あ i い u う e え o お
			ka か ki き ku く ke け ko こ
			ga が gi ぎ gu ぐ ge げ go ご
			sa さ shi し si し su す se せ so そ
			za ざ ji じ|ぢ zi じ|ぢ zu ず|づ ze ぜ zo ぞ
			ta た chi ち ti ち tsu つ tu つ te て to と
			da だ di ぢ du づ de で do ど
			na な ni に nu ぬ ne ね no の
			ha は hi ひ fu ふ hu ふ he へ ho ほ
			ba ば bi び bu ぶ be べ bo ぼ
			pa ぱ pi ぴ pu ぷ pe ぺ po ぽ
			ma ま mi み mu む me め mo も
			ya や yu ゆ yo よ
			ra ら ri り ru る re れ ro ろ
			wa わ wo を
			kya きゃ kyu きゅ kyo きょ
			gya ぎゃ gyu ぎゅ gyo ぎょ
			sha しゃ shu しゅ sho しょ sya しゃ syu しゅ syo しょ
			ja じゃ ju じゅ jo じょ jya じゃ jyu じゅ jyo じょ zya じゃ zyu じゅ zyo じょ
			cha ちゃ chu ちゅ cho ちょ tya ちゃ tyu ちゅ tyo ちょ cya ちゃ cyu ちゅ cyo ちょ
			nya にゃ nyu にゅ nyo にょ
			hya ひゃ hyu ひゅ hyo ひょ
			bya びゃ byu びゅ byo びょ
			pya ぴゃ pyu ぴゅ pyo ぴょ
			mya みゃ myu みゅ myo みょ
			rya りゃ ryu りゅ ryo りょ
			fa ふぁ fi ふぃ fe ふぇ fo ふぉ
			""";

	static final Map<String, List<String>> SYLLABLES = new HashMap<>();
	static final int LONGEST = 3;

	static {
		String[] words = ROWS.split("\\s+");
		for (int i = 0; i + 1 < words.length; i += 2) {
			SYLLABLES.put(words[i], List.of(words[i + 1].split("\\|")));
		}
	}

	private RomajiTable() {
	}

}
