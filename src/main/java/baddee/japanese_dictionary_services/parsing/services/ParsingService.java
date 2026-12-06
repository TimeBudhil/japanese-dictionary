package baddee.japanese_dictionary_services.parsing.services;

import java.util.List;

import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.normalization.NormalizationApi;
import baddee.japanese_dictionary_services.parsing.Deinflection;
import baddee.japanese_dictionary_services.parsing.InputType;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.Word;

/** Implements {@link ParsingApi}. */
@Service
public class ParsingService implements ParsingApi {

	private final NormalizationApi normalization;
	private final SentenceSplitter splitter = new SentenceSplitter();

	public ParsingService(NormalizationApi normalization) {
		this.normalization = normalization;
	}

	@Override
	public InputType detectInputType(String text) {
		if (text == null || text.isBlank()) {
			throw new IllegalArgumentException("Input must not be blank");
		}
		String trimmed = text.strip();
		if (containsJapanese(trimmed)) {
			return InputType.JAPANESE;
		}
		if (trimmed.length() >= 2 && trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
			return InputType.ENGLISH;
		}
		return normalization.isRomaji(trimmed) ? InputType.ROMAJI : InputType.ENGLISH;
	}

	@Override
	public List<Word> splitSentence(String sentence) {
		return splitter.split(sentence);
	}

	@Override
	public List<Deinflection> deinflect(String text) {
		if (text == null || text.isBlank()) {
			throw new IllegalArgumentException("Input must not be blank");
		}
		return Deinflector.deinflect(text.strip());
	}

	private static boolean containsJapanese(String text) {
		return text.codePoints().anyMatch(cp -> {
			Character.UnicodeScript script = Character.UnicodeScript.of(cp);
			return script == Character.UnicodeScript.HIRAGANA || script == Character.UnicodeScript.KATAKANA
					|| script == Character.UnicodeScript.HAN;
		});
	}

}
