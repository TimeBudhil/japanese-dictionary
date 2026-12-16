package baddee.japanese_dictionary_services.parsing.services;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.normalization.NormalizationApi;
import baddee.japanese_dictionary_services.parsing.Deinflection;
import baddee.japanese_dictionary_services.parsing.InputType;
import baddee.japanese_dictionary_services.parsing.ParsedWord;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.Word;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** Implements {@link ParsingApi}. */
@Service
public class ParsingService implements ParsingApi {

	private final NormalizationApi normalization;
	private final VocabularyApi vocabulary;
	private final SentenceSplitter splitter = new SentenceSplitter();

	public ParsingService(NormalizationApi normalization, VocabularyApi vocabulary) {
		this.normalization = normalization;
		this.vocabulary = vocabulary;
	}

	@Override
	public InputType detectInputType(String text) {
		String trimmed = requireText(text);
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
	public List<ParsedWord> parse(String text) {
		List<Word> words = splitter.split(text);
		if (words.isEmpty()) {
			return List.of();
		}
		Map<String, Long> entSeqs = vocabulary
				.findExactEntSeqs(words.stream().map(Word::dictionaryForm).collect(Collectors.toSet()));
		Map<Long, VocabEntryDetail> entries = entSeqs.isEmpty() ? Map.of()
				: vocabulary.findAllByEntSeq(entSeqs.values().stream().distinct().toList()).stream()
						.collect(Collectors.toMap(VocabEntryDetail::entSeq, Function.identity(), (a, b) -> a));
		return words.stream().map(word -> {
			Long entSeq = entSeqs.get(word.dictionaryForm());
			List<FuriganaSegment> furigana = entSeq == null ? List.of()
					: furiganaOf(entries.get(entSeq), word.dictionaryForm());
			return new ParsedWord(word.surface(), word.dictionaryForm(), word.reading(), entSeq, furigana);
		}).toList();
	}

	/** Furigana of the first stored reading of the entry's kanji writing equal to the form; empty otherwise (D156). */
	private List<FuriganaSegment> furiganaOf(VocabEntryDetail entry, String dictionaryForm) {
		if (entry == null || !entry.kanji().contains(dictionaryForm)) {
			return List.of();
		}
		return entry.readings().stream()
				.map(reading -> vocabulary.findFurigana(dictionaryForm, reading))
				.flatMap(Optional::stream)
				.findFirst()
				.orElse(List.of());
	}

	@Override
	public List<Deinflection> deinflect(String text) {
		return Deinflector.deinflect(requireText(text));
	}

	private static String requireText(String text) {
		if (text == null || text.isBlank()) {
			throw new IllegalArgumentException("Input must not be blank");
		}
		return text.strip();
	}

	private static boolean containsJapanese(String text) {
		return text.codePoints().anyMatch(cp -> {
			Character.UnicodeScript script = Character.UnicodeScript.of(cp);
			return script == Character.UnicodeScript.HIRAGANA || script == Character.UnicodeScript.KATAKANA
					|| script == Character.UnicodeScript.HAN;
		});
	}

}
