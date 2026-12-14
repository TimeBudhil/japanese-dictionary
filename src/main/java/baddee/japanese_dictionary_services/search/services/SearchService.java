package baddee.japanese_dictionary_services.search.services;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Service;
import org.springframework.web.ErrorResponseException;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.kanji.KanjiCandidate;
import baddee.japanese_dictionary_services.kanji.KanjiSummary;
import baddee.japanese_dictionary_services.names.NameCandidate;
import baddee.japanese_dictionary_services.names.NameDetail;
import baddee.japanese_dictionary_services.names.NamesApi;
import baddee.japanese_dictionary_services.search.dto.SearchHit;
import baddee.japanese_dictionary_services.search.models.Candidate;
import baddee.japanese_dictionary_services.search.models.CandidateType;
import baddee.japanese_dictionary_services.search.models.MatchTier;
import baddee.japanese_dictionary_services.search.models.SearchInput;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/**
 * Unified search (R7.1): reads the input, asks each chosen module for its first
 * (page+1)×size candidates through its public API only, ranks them together with
 * {@link RankingComparator} and returns the page slice (D125). Retired entries never arrive,
 * because the modules' searches exclude them (D76).
 */
@Service
public class SearchService {

	/** Same window as vocabulary paging (R1.3, D125). */
	static final int MAX_HITS = 10_000;

	private final InputReader inputReader;
	private final VocabularyApi vocabulary;
	private final KanjiApi kanji;
	private final NamesApi names;

	SearchService(InputReader inputReader, VocabularyApi vocabulary, KanjiApi kanji, NamesApi names) {
		this.inputReader = inputReader;
		this.vocabulary = vocabulary;
		this.kanji = kanji;
		this.names = names;
	}

	public Page<SearchHit> search(String typed, Set<CandidateType> types, Pageable pageable) {
		long wanted = (long) (pageable.getPageNumber() + 1) * pageable.getPageSize();
		if (wanted > MAX_HITS) {
			throw new ErrorResponseException(HttpStatus.BAD_REQUEST, ProblemDetail.forStatusAndDetail(
					HttpStatus.BAD_REQUEST,
					"Only the first " + MAX_HITS + " results can be paged through. Refine the query."), null);
		}
		int limit = (int) wanted;
		SearchInput input = inputReader.read(typed);

		List<Candidate> candidates = new ArrayList<>();
		Map<String, KanjiSummary> kanjiById = new HashMap<>();
		long total = 0;
		if (types.contains(CandidateType.VOCABULARY)) {
			Page<VocabCandidate> found = vocabulary.findCandidates(input.query(), PageRequest.of(0, limit));
			found.forEach(c -> candidates.add(new Candidate(CandidateType.VOCABULARY, String.valueOf(c.entSeq()),
					tier(c.tier().name()), c.common(), null)));
			total += found.getTotalElements();
		}
		if (types.contains(CandidateType.KANJI)) {
			List<KanjiCandidate> found = kanji.findCandidates(input.query(), limit);
			for (KanjiCandidate c : found) {
				KanjiSummary k = c.kanji();
				kanjiById.put(k.character(), k);
				candidates.add(new Candidate(CandidateType.KANJI, k.character(),
						c.exact() ? MatchTier.EXACT : MatchTier.PREFIX, k.frequency() != null, k.frequency()));
			}
			total += found.size() < limit ? found.size()
					: kanji.searchText(input.query(), PageRequest.of(0, 1)).getTotalElements();
		}
		if (types.contains(CandidateType.NAMES)) {
			Page<NameCandidate> found = names.findCandidates(input.query(), PageRequest.of(0, limit));
			found.forEach(c -> candidates.add(new Candidate(CandidateType.NAMES, String.valueOf(c.entSeq()),
					tier(c.tier().name()), false, null)));
			total += found.getTotalElements();
		}

		candidates.sort(new RankingComparator(input.kind(), input.query()));
		int from = (int) Math.min(pageable.getOffset(), candidates.size());
		List<Candidate> slice = candidates.subList(from, Math.min(from + pageable.getPageSize(), candidates.size()));
		return new PageImpl<>(load(slice, kanjiById), pageable, total);
	}

	private List<SearchHit> load(List<Candidate> slice, Map<String, KanjiSummary> kanjiById) {
		Map<CandidateType, List<Long>> ids = new EnumMap<>(CandidateType.class);
		for (Candidate c : slice) {
			if (c.type() != CandidateType.KANJI) {
				ids.computeIfAbsent(c.type(), t -> new ArrayList<>()).add(Long.valueOf(c.id()));
			}
		}
		Map<Long, VocabEntryDetail> words = new HashMap<>();
		vocabulary.findAllByEntSeq(ids.getOrDefault(CandidateType.VOCABULARY, List.of()))
				.forEach(w -> words.put(w.entSeq(), w));
		Map<Long, NameDetail> nameById = new HashMap<>();
		names.findAllByEntSeq(ids.getOrDefault(CandidateType.NAMES, List.of()))
				.forEach(n -> nameById.put(n.entSeq(), n));

		List<SearchHit> hits = new ArrayList<>();
		for (Candidate c : slice) {
			Object result = switch (c.type()) {
				case VOCABULARY -> words.get(Long.valueOf(c.id()));
				case KANJI -> kanjiById.get(c.id());
				case NAMES -> nameById.get(Long.valueOf(c.id()));
			};
			if (result != null) { // an id in Elasticsearch but not in Postgres is skipped
				hits.add(new SearchHit(c.type(), result));
			}
		}
		return hits;
	}

	/** The modules' own tiers share the search tiers' names (EXACT, PREFIX, PARTIAL). */
	private static MatchTier tier(String name) {
		return MatchTier.valueOf(name);
	}
}
