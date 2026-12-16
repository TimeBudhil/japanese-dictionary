package baddee.japanese_dictionary_services.parsing.services;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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
		Map<String, List<VocabEntryDetail>> candidates = vocabulary
				.findExactEntries(words.stream().map(Word::dictionaryForm).collect(Collectors.toSet()));
		return words.stream().map(word -> {
			String reading = toHiragana(word.reading());
			VocabEntryDetail entry = choose(candidates.getOrDefault(word.dictionaryForm(), List.of()), reading);
			List<FuriganaSegment> furigana = entry == null ? List.of()
					: furiganaOf(entry, word.dictionaryForm(), reading);
			return new ParsedWord(word.surface(), word.dictionaryForm(), word.reading(),
					entry == null ? null : entry.entSeq(), furigana);
		}).toList();
	}

	/**
	 * The entry sharing the parsed reading; among several (or none) a common one, then the lowest ent_seq.
	 * Null when there are no candidates.
	 */
	private static VocabEntryDetail choose(List<VocabEntryDetail> candidates, String reading) {
		List<VocabEntryDetail> pool = candidates;
		if (reading != null) {
			List<VocabEntryDetail> sameReading = candidates.stream().filter(e -> e.readings().contains(reading))
					.toList();
			if (!sameReading.isEmpty()) {
				pool = sameReading;
			}
		}
		return pool.stream()
				.min(Comparator.comparing((VocabEntryDetail e) -> !e.common()).thenComparingLong(VocabEntryDetail::entSeq))
				.orElse(null);
	}

	/** Katakana to hiragana (kuromoji reports katakana); null stays null. */
	private static String toHiragana(String text) {
		if (text == null) {
			return null;
		}
		StringBuilder out = new StringBuilder();
		text.codePoints().forEach(cp -> out.appendCodePoint(cp >= 0x30A1 && cp <= 0x30F6 ? cp - 0x60 : cp));
		return out.toString();
	}

	/** Furigana of a stored reading of the entry's kanji writing equal to the form, the parsed reading first (D156). */
	private List<FuriganaSegment> furiganaOf(VocabEntryDetail entry, String dictionaryForm, String parsedReading) {
		if (!entry.kanji().contains(dictionaryForm)) {
			return List.of();
		}
		return entry.readings().stream()
				.sorted(Comparator.comparing((String r) -> !r.equals(parsedReading)))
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
