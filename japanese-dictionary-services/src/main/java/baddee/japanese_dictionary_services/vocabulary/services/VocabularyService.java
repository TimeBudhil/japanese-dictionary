package baddee.japanese_dictionary_services.vocabulary.services;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;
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
	private final baddee.japanese_dictionary_services.vocabulary.repository.VocabularyRepository repository;
	private final VocabSearchClient searchClient;

	/** Known tag codes; refreshed from Postgres when a tag is not in it, so a new code is picked up. */
	private volatile Set<String> knownTags = Set.of();

	public VocabularyService(VocabEntryReader reader, VocabSearchClient searchClient,
			baddee.japanese_dictionary_services.vocabulary.repository.VocabularyRepository repository) {
		this.reader = reader;
		this.repository = repository;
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
	public java.util.Map<String, Long> findExactEntSeqs(java.util.Collection<String> forms) {
		return searchClient.findExactEntSeqs(forms);
	}

	@Override
	public java.util.Map<String, List<VocabEntryDetail>> findExactEntries(java.util.Collection<String> forms) {
		java.util.Map<String, List<VocabCandidate>> candidates = searchClient.findExactCandidates(forms);
		List<Long> ids = candidates.values().stream().flatMap(List::stream).map(VocabCandidate::entSeq).distinct()
				.toList();
		if (ids.isEmpty()) {
			return java.util.Map.of();
		}
		java.util.Map<Long, VocabEntryDetail> byId = new java.util.HashMap<>();
		reader.findAllByEntSeq(ids).forEach(entry -> byId.put(entry.entSeq(), entry));
		java.util.Map<String, List<VocabEntryDetail>> result = new java.util.LinkedHashMap<>();
		candidates.forEach((form, list) -> {
			List<VocabEntryDetail> entries = list.stream().map(c -> byId.get(c.entSeq()))
					.filter(java.util.Objects::nonNull).toList();
			if (!entries.isEmpty()) {
				result.put(form, entries);
			}
		});
		return result;
	}

	@Override
	public Optional<List<FuriganaSegment>> findFurigana(String writing, String reading) {
		return reader.findFurigana(writing, reading);
	}

	@Override
	public Page<VocabEntryDetail> searchEntriesContainingKanji(String kanji, Pageable pageable) {
		Page<VocabCandidate> candidates = searchClient.findContainingKanji(kanji, pageable);
		List<Long> ids = candidates.getContent().stream().map(VocabCandidate::entSeq).toList();
		return new PageImpl<>(reader.findAllByEntSeq(ids), pageable, candidates.getTotalElements());
	}

	@Override
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public long countCommon() {
		return repository.countActiveCommon();
	}

	@Override
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public Page<VocabCandidate> findByJlpt(int level, Pageable pageable) {
		List<VocabCandidate> content = repository
				.findActiveByJlpt(level, pageable.getOffset(), pageable.getPageSize()).stream()
				.map(row -> new VocabCandidate(((Number) row[0]).longValue(),
						baddee.japanese_dictionary_services.vocabulary.MatchTier.EXACT, Boolean.TRUE.equals(row[1])))
				.toList();
		return new PageImpl<>(content, pageable, repository.countActiveByJlpt(level));
	}

	@Override
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public Optional<VocabCandidate> findCommonAt(long index) {
		return repository.findActiveCommonEntSeqAt(index)
				.map(id -> new VocabCandidate(id, baddee.japanese_dictionary_services.vocabulary.MatchTier.EXACT, true));
	}

	@Override
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public Page<VocabCandidate> findByField(String code, Pageable pageable) {
		return repository.findActiveByField(code, pageable).map(VocabularyService::toCandidate);
	}

	@Override
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public Page<VocabCandidate> findByDialect(String code, Pageable pageable) {
		return repository.findActiveByDial(code, pageable).map(VocabularyService::toCandidate);
	}

	private static VocabCandidate toCandidate(baddee.japanese_dictionary_services.vocabulary.repository.VocabularyRepository.EntryFlag row) {
		return new VocabCandidate(row.getEntSeq(), baddee.japanese_dictionary_services.vocabulary.MatchTier.EXACT,
				Boolean.TRUE.equals(row.getCommon()));
	}

	@Override
	public Page<VocabCandidate> findCommonCandidates(Pageable pageable) {
		return searchClient.findCommon(pageable);
	}

	@Override
	public Page<VocabCandidate> findCandidates(String query, List<String> tags, Pageable pageable) {
		List<String> wanted = tags == null ? List.of() : tags.stream().distinct().toList();
		requireKnown(wanted);
		return searchClient.findCandidates(query, wanted, pageable);
	}

	/**
	 * The total comes from Elasticsearch. If an id is in ES but not in Postgres (the updater
	 * writes them separately), that entry is skipped, so a page can be shorter than its size.
	 */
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
