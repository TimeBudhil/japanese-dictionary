package baddee.japanese_dictionary_services.vocabulary.services;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.UnknownTagException;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;
import baddee.japanese_dictionary_services.vocabulary.integration.VocabSearchClient;

/**
 * Implements {@link VocabularyApi}: Elasticsearch for candidates ({@link VocabSearchClient}),
 * Postgres for full entries ({@link VocabEntryReader}).
 */
@Service
public class VocabularyService implements VocabularyApi {

	private final VocabEntryReader reader;
	private final VocabSearchClient searchClient;

	/** Known tag codes; refreshed from Postgres when a tag is not in it, so a new code is picked up. */
	private volatile Set<String> knownTags = Set.of();

	public VocabularyService(VocabEntryReader reader, VocabSearchClient searchClient) {
		this.reader = reader;
		this.searchClient = searchClient;
	}

	@Override
	public Optional<VocabEntryDetail> findByEntSeq(long entSeq) {
		return reader.findByEntSeq(entSeq);
	}

	@Override
	public List<VocabEntryDetail> findAllByEntSeq(List<Long> entSeqs) {
		return reader.findAllByEntSeq(entSeqs);
	}

	@Override
	public Page<VocabCandidate> findCandidates(String query, Pageable pageable) {
		return searchClient.findCandidates(query, pageable);
	}

	/**
	 * The total comes from Elasticsearch. If an id is in ES but not in Postgres (the updater
	 * writes them separately), that entry is skipped, so a page can be shorter than its size.
	 */
	@Override
	public Page<VocabEntryDetail> searchEntries(String query, Pageable pageable) {
		Page<VocabCandidate> candidates = searchClient.findCandidates(query, pageable);
		List<Long> ids = candidates.getContent().stream().map(VocabCandidate::entSeq).toList();
		return new PageImpl<>(reader.findAllByEntSeq(ids), pageable, candidates.getTotalElements());
	}

	@Override
	public Page<VocabEntryDetail> searchEntriesContainingKanji(String kanji, Pageable pageable) {
		Page<VocabCandidate> candidates = searchClient.findContainingKanji(kanji, pageable);
		List<Long> ids = candidates.getContent().stream().map(VocabCandidate::entSeq).toList();
		return new PageImpl<>(reader.findAllByEntSeq(ids), pageable, candidates.getTotalElements());
	}

	@Override
	public Page<VocabCandidate> findCandidates(String query, List<String> tags, Pageable pageable) {
		List<String> wanted = tags == null ? List.of() : tags.stream().map(String::strip).distinct().toList();
		requireKnown(wanted);
		return searchClient.findCandidates(query, wanted, pageable);
	}

	@Override
	public Page<VocabEntryDetail> searchEntries(String query, List<String> tags, Pageable pageable) {
		Page<VocabCandidate> candidates = findCandidates(query, tags, pageable);
		List<Long> ids = candidates.getContent().stream().map(VocabCandidate::entSeq).toList();
		return new PageImpl<>(reader.findAllByEntSeq(ids), pageable, candidates.getTotalElements());
	}

	private void requireKnown(List<String> tags) {
		if (knownTags.containsAll(tags)) {
			return;
		}
		knownTags = reader.findAllTagCodes();
		List<String> unknown = tags.stream().filter(t -> !knownTags.contains(t)).toList();
		if (!unknown.isEmpty()) {
			throw new UnknownTagException(unknown);
		}
	}
}
