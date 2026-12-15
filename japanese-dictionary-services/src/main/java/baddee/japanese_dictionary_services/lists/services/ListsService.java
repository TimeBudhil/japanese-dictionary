package baddee.japanese_dictionary_services.lists.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.lists.ListSummary;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.vocabulary.UnknownTagException;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** Implements {@link ListsApi}. Word lists are built through {@link VocabularyApi} only (D10). */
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
			ListDefinition.tagged("slang", "Slang", "sl"));

	/** Search paging reaches only the first 10,000 hits, so the word of the day is picked among those. */
	private static final long REACHABLE_WORDS = 10_000;

	private final VocabularyApi vocabulary;
	private final Clock clock;

	public ListsService(VocabularyApi vocabulary, Clock clock) {
		this.vocabulary = vocabulary;
		this.clock = clock;
	}

	/**
	 * Index = first 8 bytes of SHA-256 of the UTC date (ISO text), as an unsigned number, mod the
	 * count of common words, over the common list's stable order (by id) (D155). Nothing is stored.
	 */
	@Override
	public Optional<VocabCandidate> wordOfTheDay() {
		long total = vocabulary.findCommonCandidates(PageRequest.of(0, 1)).getTotalElements();
		long count = Math.min(total, REACHABLE_WORDS);
		if (count == 0) {
			return Optional.empty();
		}
		long index = Long.remainderUnsigned(dateHash(LocalDate.now(clock.withZone(java.time.ZoneOffset.UTC))), count);
		return vocabulary.findCommonCandidates(PageRequest.of((int) index, 1)).stream().findFirst();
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
				.map(d -> wordPage(d, pageable));
	}

	private Page<?> wordPage(ListDefinition definition, Pageable pageable) {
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
