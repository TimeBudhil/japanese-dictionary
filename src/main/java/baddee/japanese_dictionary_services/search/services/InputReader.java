package baddee.japanese_dictionary_services.search.services;

import org.springframework.stereotype.Component;

import baddee.japanese_dictionary_services.search.models.InputKind;
import baddee.japanese_dictionary_services.search.models.SearchInput;

/**
 * The input-reading step of search: turns the typed {@code q} into what the modules are asked.
 * For now it reads the input as typed (Japanese when it has kana or kanji, else English); romaji,
 * deinflection and {@code lang} are added here by task 07 without touching {@link SearchService}.
 */
@Component
class InputReader {

	SearchInput read(String typed) {
		String query = typed.strip();
		boolean japanese = query.codePoints().anyMatch(InputReader::isJapanese);
		return new SearchInput(query, japanese ? InputKind.JAPANESE : InputKind.ENGLISH);
	}

	private static boolean isJapanese(int codePoint) {
		Character.UnicodeScript script = Character.UnicodeScript.of(codePoint);
		return script == Character.UnicodeScript.HAN || script == Character.UnicodeScript.HIRAGANA
				|| script == Character.UnicodeScript.KATAKANA;
	}
}
