package baddee.japanese_dictionary_services.normalization.services;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

import baddee.japanese_dictionary_services.normalization.KanaConversion;

/** Turns romaji into hiragana: tokenizes with {@link RomajiTable} plus the rules below. */
final class RomajiConverter {

	/** Stops a string of ambiguous syllables from producing an unbounded list of alternatives. */
	private static final int MAX_SPELLINGS = 16;
	private static final String VOWELS = "aiueo";
	/** Marks a macron: the preceding vowel is long. */
	private static final char LONG = '~';

	private RomajiConverter() {
	}

	static Optional<KanaConversion> convert(String text) {
		if (text == null || text.isEmpty()) {
			return Optional.empty();
		}
		String s = expandMacrons(text.toLowerCase(Locale.ROOT));
		List<List<String>> tokens = new ArrayList<>();
		char lastVowel = 0;
		int i = 0;
		while (i < s.length()) {
			char c = s.charAt(i);
			if (c == LONG) {
				if (lastVowel == 0) {
					return Optional.empty();
				}
				tokens.add(lastVowel == 'o' ? List.of("う", "お") : List.of(String.valueOf(kana(lastVowel))));
				i++;
				continue;
			}
			if (c == 'n') {
				char next = i + 1 < s.length() ? s.charAt(i + 1) : 0;
				char after = i + 2 < s.length() ? s.charAt(i + 2) : 0;
				if (next == 'y' && i > 0 && "auo".indexOf(after) >= 0 && after != 0) {
					// Mid-word nya/nyu/nyo is ambiguous (konya = こんや, nyuu = にゅう): ん+や is the main
					// spelling, the yōon にゃ the alternative. At the start of a word it is always the yōon.
					tokens.add(List.of("ん" + RomajiTable.SYLLABLES.get("y" + after).get(0),
							RomajiTable.SYLLABLES.get("ny" + after).get(0)));
					lastVowel = after;
					i += 3;
					continue;
				}
			}
			int moraic = moraicNWidth(s, i);
			if (moraic < 0) {
				return Optional.empty();
			}
			if (moraic > 0) {
				tokens.add(List.of("ん"));
				i += moraic;
				lastVowel = 0;
				continue;
			}
			if (isDoubled(s, i)) {
				tokens.add(List.of("っ"));
				i++;
				lastVowel = 0;
				continue;
			}
			List<String> options = null;
			int len = Math.min(RomajiTable.LONGEST, s.length() - i);
			for (; len > 0; len--) {
				options = RomajiTable.SYLLABLES.get(s.substring(i, i + len));
				if (options != null) {
					break;
				}
			}
			if (options == null) {
				return Optional.empty();
			}
			String chunk = s.substring(i, i + len);
			// A vowel right after an o-ending syllable (oo) may be written お or, as a long o, う.
			if (len == 1 && lastVowel == 'o' && chunk.equals("o")) {
				options = List.of("お", "う");
			}
			tokens.add(options);
			lastVowel = chunk.charAt(len - 1);
			i += len;
		}
		return Optional.of(combine(tokens));
	}

	/**
	 * How many characters of a moraic ん start at {@code i}: 0 if none (na, nya and doubled consonants
	 * go through the table), -1 for {@code n'} not followed by a vowel or y. A lone {@code n}, {@code nn}
	 * and {@code n'} are ん, and so is classic Hepburn {@code m} before b or p (shimbun, sempai); {@code mm}
	 * stays っ+ま as in wāpuro.
	 */
	private static int moraicNWidth(String s, int i) {
		char c = s.charAt(i);
		char next = i + 1 < s.length() ? s.charAt(i + 1) : 0;
		char after = i + 2 < s.length() ? s.charAt(i + 2) : 0;
		if (c == 'm') {
			return next == 'b' || next == 'p' ? 1 : 0;
		}
		if (c != 'n' || isVowel(next) || next == 'y') {
			return 0;
		}
		boolean vowelOrY = isVowel(after) || after == 'y';
		if (next == '\'') {
			return vowelOrY ? 2 : -1;
		}
		return next == 'n' && !vowelOrY ? 2 : 1;
	}

	private static boolean isDoubled(String s, int i) {
		char c = s.charAt(i);
		if (c < 'a' || c > 'z' || isVowel(c) || c == 'n' || c == 'y') {
			return false;
		}
		if (i + 1 >= s.length()) {
			return false;
		}
		char next = s.charAt(i + 1);
		return next == c || (c == 't' && s.startsWith("ch", i + 1));
	}

	private static boolean isVowel(char c) {
		return c != 0 && VOWELS.indexOf(c) >= 0;
	}

	private static char kana(char vowel) {
		return "あいうえお".charAt(VOWELS.indexOf(vowel));
	}

	private static String expandMacrons(String s) {
		StringBuilder out = new StringBuilder();
		for (char c : s.toCharArray()) {
			int v = "āīūēō".indexOf(c);
			if (v >= 0) {
				out.append(VOWELS.charAt(v)).append(LONG);
			}
			else {
				out.append(c);
			}
		}
		return out.toString();
	}

	/** Cartesian product of each token's options; the first of each is the main spelling. */
	private static KanaConversion combine(List<List<String>> tokens) {
		Set<String> spellings = new LinkedHashSet<>(List.of(""));
		for (List<String> options : tokens) {
			Set<String> next = new LinkedHashSet<>();
			for (String prefix : spellings) {
				for (String option : options) {
					next.add(prefix + option);
				}
			}
			spellings = next;
			if (spellings.size() > MAX_SPELLINGS) {
				spellings = new LinkedHashSet<>(new ArrayList<>(spellings).subList(0, MAX_SPELLINGS));
			}
		}
		List<String> all = new ArrayList<>(spellings);
		return new KanaConversion(all.get(0), List.copyOf(all.subList(1, all.size())));
	}

}
