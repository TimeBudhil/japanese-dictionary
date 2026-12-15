package baddee.japanese_dictionary_services.vocabulary.services;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import baddee.japanese_dictionary_services.vocabulary.FuriganaForm;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabSense;
import baddee.japanese_dictionary_services.vocabulary.models.Reading;
import baddee.japanese_dictionary_services.vocabulary.models.Sense;
import baddee.japanese_dictionary_services.vocabulary.models.VocabEntry;
import baddee.japanese_dictionary_services.vocabulary.repository.VocabularyRepository;
import baddee.japanese_dictionary_services.vocabulary.repository.VocabularyRepository.FuriganaRow;

/**
 * Loads entries from Postgres and maps them to {@link VocabEntryDetail} inside one read-only
 * transaction, so the lazy, batch-loaded collections work with {@code open-in-view=false}.
 *
 * <p>It is a separate bean (not methods on {@link VocabularyService}) so the transaction
 * proxy applies, and so the Elasticsearch call in {@code searchEntries} runs outside the
 * transaction and does not hold a database connection.
 */
@Component
public class VocabEntryReader {

	private final VocabularyRepository repository;

	public VocabEntryReader(VocabularyRepository repository) {
		this.repository = repository;
	}

	@Transactional(readOnly = true)
	public Optional<VocabEntryDetail> findByEntSeq(long entSeq) {
		return repository.findByEntSeq(entSeq).map(entry -> withFurigana(List.of(entry)).get(0));
	}

	/** Same order as {@code entSeqs}; unknown ids skipped, duplicates kept once. */
	@Transactional(readOnly = true)
	public List<VocabEntryDetail> findAllByEntSeq(List<Long> entSeqs) {
		if (entSeqs.isEmpty()) {
			return List.of();
		}
		LinkedHashSet<Long> ordered = new LinkedHashSet<>(entSeqs);
		Map<Long, VocabEntry> byId = repository.findByEntSeqIn(ordered).stream()
				.collect(Collectors.toMap(VocabEntry::getEntSeq, Function.identity()));
		return withFurigana(ordered.stream().map(byId::get).filter(entry -> entry != null).toList());
	}

	/** Segments of one stored (writing, reading) pair, or empty when the data lists none. */
	@Transactional(readOnly = true)
	public Optional<List<FuriganaSegment>> findFurigana(String writing, String reading) {
		return Optional.ofNullable(furiganaByPair(List.of(writing)).get(new Pair(writing, reading)));
	}

	private record Pair(String writing, String reading) {
	}

	private Map<Pair, List<FuriganaSegment>> furiganaByPair(Collection<String> writings) {
		Map<Pair, List<FuriganaSegment>> byPair = new LinkedHashMap<>();
		if (writings.isEmpty()) {
			return byPair;
		}
		for (FuriganaRow row : repository.findFuriganaRows(writings)) {
			byPair.computeIfAbsent(new Pair(row.getWriting(), row.getReading()), k -> new ArrayList<>())
					.add(new FuriganaSegment(row.getText(), row.getSegmentReading()));
		}
		return byPair;
	}

	/** One furigana query for all the entries; kanji entries get their stored pairs, kana-only ones a plain segment. */
	private List<VocabEntryDetail> withFurigana(List<VocabEntry> entries) {
		Set<String> writings = new LinkedHashSet<>();
		for (VocabEntry entry : entries) {
			entry.getReadings().stream().filter(Reading::isKanji).forEach(r -> writings.add(r.getText()));
		}
		Map<Pair, List<FuriganaSegment>> stored = furiganaByPair(writings);
		return entries.stream().map(entry -> {
			VocabEntryDetail detail = toDetail(entry);
			List<FuriganaForm> forms = new ArrayList<>();
			if (detail.kanji().isEmpty()) {
				for (String reading : detail.readings()) {
					forms.add(new FuriganaForm(reading, reading, List.of(new FuriganaSegment(reading, null))));
				}
			} else {
				for (String writing : detail.kanji()) {
					for (String reading : detail.readings()) {
						List<FuriganaSegment> segments = stored.get(new Pair(writing, reading));
						if (segments != null) {
							forms.add(new FuriganaForm(writing, reading, segments));
						}
					}
				}
			}
			return new VocabEntryDetail(detail.entSeq(), detail.common(), detail.kanji(), detail.readings(),
					detail.senses(), forms);
		}).toList();
	}

	@Transactional(readOnly = true)
	public Set<String> findAllTagCodes() {
		return new HashSet<>(repository.findAllTagCodes());
	}

	static VocabEntryDetail toDetail(VocabEntry entry) {
		List<Reading> readings = entry.getReadings();
		return new VocabEntryDetail(
				entry.getEntSeq(),
				entry.isCommon(),
				readings.stream().filter(Reading::isKanji).map(Reading::getText).toList(),
				readings.stream().filter(reading -> !reading.isKanji()).map(Reading::getText).toList(),
				entry.getSenses().stream().map(VocabEntryReader::toSense).toList());
	}

	private static VocabSense toSense(Sense sense) {
		return new VocabSense(sense.getGlosses(), sense.getPartsOfSpeech(), sense.getMiscTags());
	}
}
