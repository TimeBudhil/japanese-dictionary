package baddee.japanese_dictionary_services.kanji.services;

import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/**
 * A kanji search query split into the three things it can match (D113): an English meaning, an
 * on or kun reading (kana, or romaji converted through {@code normalization}) and the kanji
 * characters it contains. Any of them may be empty.
 *
 * @param meaning the lower-cased query, matched against meanings
 * @param readings hiragana and katakana spellings to match against readings; empty unless the
 *        query is kana or valid romaji
 * @param characters the Han characters in the query, each once
 */
record KanjiQueryTerms(String meaning, Set<String> readings, Set<String> characters) {

	static KanjiQueryTerms of(String query, NormalizationApi normalization) {
		String text = query.strip();
		Set<String> readings = new LinkedHashSet<>();
		if (isKana(text)) {
			addBothScripts(readings, text);
		}
		else {
			normalization.romajiToKana(text).ifPresent(conversion -> {
				addBothScripts(readings, conversion.kana());
				conversion.alternatives().forEach(alternative -> addBothScripts(readings, alternative));
			});
		}
		Set<String> characters = new LinkedHashSet<>();
		text.codePoints()
				.filter(cp -> Character.UnicodeScript.of(cp) == Character.UnicodeScript.HAN)
				.forEach(cp -> characters.add(Character.toString(cp)));
		return new KanjiQueryTerms(text.toLowerCase(Locale.ROOT), readings, characters);
	}

	/** The meaning as a SQL {@code LIKE ... ESCAPE '\'} prefix pattern. */
	String meaningPrefixPattern() {
		return meaning.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
	}

	/** Regex (Postgres) matching a reading that starts with any of {@link #readings}; never matches if empty. */
	String readingPrefixRegex() {
		return readings.isEmpty() ? "(?!)" : "^(?:" + String.join("|", readings) + ")";
	}

	private static boolean isKana(String text) {
		return !text.isEmpty() && text.codePoints().allMatch(cp -> {
			Character.UnicodeScript script = Character.UnicodeScript.of(cp);
			return script == Character.UnicodeScript.HIRAGANA || script == Character.UnicodeScript.KATAKANA
					|| cp == 'ー';
		});
	}

	private static void addBothScripts(Set<String> into, String kana) {
		StringBuilder hiragana = new StringBuilder();
		StringBuilder katakana = new StringBuilder();
		kana.codePoints().forEach(cp -> {
			if (cp >= 'ァ' && cp <= 'ヶ') {
				katakana.appendCodePoint(cp);
				hiragana.appendCodePoint(cp - 0x60);
			}
			else if (cp >= 'ぁ' && cp <= 'ゖ') {
				hiragana.appendCodePoint(cp);
				katakana.appendCodePoint(cp + 0x60);
			}
			else {
				hiragana.appendCodePoint(cp);
				katakana.appendCodePoint(cp);
			}
		});
		into.add(hiragana.toString());
		into.add(katakana.toString());
	}
}
