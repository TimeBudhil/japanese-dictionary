package baddee.japanese_dictionary_services.lists.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.lists.ListKind;
import baddee.japanese_dictionary_services.lists.ListSummary;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.vocabulary.UnknownTagException;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** Implements {@link ListsApi}. Word lists are built through {@link VocabularyApi}, kanji lists through {@link KanjiApi} (D10). */
@Service
public class ListsService implements ListsApi {

	private static final List<ListDefinition> DEFINITIONS = List.of(
			ListDefinition.commonWords(),
			ListDefinition.tagged("pos-noun", "Nouns", "n"),
			ListDefinition.tagged("pos-verb-ichidan", "Ichidan verbs", "v1"),
			ListDefinition.tagged("pos-adjective-i", "I-adjectives", "adj-i"),
			ListDefinition.tagged("pos-adjective-na", "Na-adjectives", "adj-na"),
			ListDefinition.tagged("pos-adverb", "Adverbs", "adv"),
			ListDefinition.tagged("expressions", "Expressions", "exp"),
			ListDefinition.tagged("slang", "Slang", "sl"),
			ListDefinition.jlpt(5),
			ListDefinition.jlpt(4),
			ListDefinition.jlpt(3),
			ListDefinition.jlpt(2),
			ListDefinition.jlpt(1),
			ListDefinition.kanji("joyo-grade-1", "Jōyō kanji, grade 1", KanjiListSource.GRADE, 1),
			ListDefinition.kanji("joyo-grade-2", "Jōyō kanji, grade 2", KanjiListSource.GRADE, 2),
			ListDefinition.kanji("joyo-grade-3", "Jōyō kanji, grade 3", KanjiListSource.GRADE, 3),
			ListDefinition.kanji("joyo-grade-4", "Jōyō kanji, grade 4", KanjiListSource.GRADE, 4),
			ListDefinition.kanji("joyo-grade-5", "Jōyō kanji, grade 5", KanjiListSource.GRADE, 5),
			ListDefinition.kanji("joyo-grade-6", "Jōyō kanji, grade 6", KanjiListSource.GRADE, 6),
			ListDefinition.kanji("joyo-grade-8", "Jōyō kanji, secondary school", KanjiListSource.GRADE, 8),
			ListDefinition.kanji("joyo", "All jōyō kanji", KanjiListSource.JOYO, 0),
			ListDefinition.kanji("old-jlpt-4", "Old JLPT level 4 kanji", KanjiListSource.OLD_JLPT, 4),
			ListDefinition.kanji("old-jlpt-3", "Old JLPT level 3 kanji", KanjiListSource.OLD_JLPT, 3),
			ListDefinition.kanji("old-jlpt-2", "Old JLPT level 2 kanji", KanjiListSource.OLD_JLPT, 2),
			ListDefinition.kanji("old-jlpt-1", "Old JLPT level 1 kanji", KanjiListSource.OLD_JLPT, 1),
			ListDefinition.kanji("kanji-frequency", "Kanji by frequency", KanjiListSource.FREQUENCY, 0));

	private final VocabularyApi vocabulary;
	private final KanjiApi kanji;
	private final Clock clock;

	public ListsService(VocabularyApi vocabulary, KanjiApi kanji, Clock clock) {
		this.vocabulary = vocabulary;
		this.kanji = kanji;
		this.clock = clock;
	}

	/**
	 * Index = first 8 bytes of SHA-256 of the UTC date (ISO text), as an unsigned number, mod the
	 * count of common words, over the common list's stable order (by id) (D155). Nothing is stored.
	 */
	@Override
	public Optional<VocabCandidate> wordOfTheDay() {
		long count = vocabulary.countCommon();
		if (count == 0) {
			return Optional.empty();
		}
		long index = Long.remainderUnsigned(dateHash(LocalDate.now(clock.withZone(java.time.ZoneOffset.UTC))), count);
		return vocabulary.findCommonAt(index);
	}

	private static long dateHash(LocalDate date) {
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256").digest(date.toString().getBytes(StandardCharsets.UTF_8));
			long value = 0;
			for (int i = 0; i < 8; i++) {
				value = (value << 8) | (digest[i] & 0xff);
			}
			return value;
		}
		catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}

	@Override
	public List<ListSummary> catalogue() {
		return DEFINITIONS.stream().map(ListDefinition::summary).toList();
	}

	@Override
	public Optional<Page<?>> findPage(String slug, Pageable pageable) {
		return DEFINITIONS.stream()
				.filter(d -> d.slug().equals(slug))
				.findFirst()
				.map(d -> d.kind() == ListKind.KANJI
						? d.kanjiSource().page(kanji, d.kanjiValue(), pageable)
						: wordPage(d, pageable));
	}

	private Page<?> wordPage(ListDefinition definition, Pageable pageable) {
		if (definition.jlptLevel() > 0) {
			return vocabulary.findByJlpt(definition.jlptLevel(), pageable);
		}
		if (definition.tags().isEmpty()) {
			return vocabulary.findCommonCandidates(pageable);
		}
		try {
			return vocabulary.findCandidates("", definition.tags(), pageable);
		}
		catch (UnknownTagException e) {
			// The code is not in the loaded data (for example no entry is an expression): an empty list.
			return Page.empty(pageable);
		}
	}
}
