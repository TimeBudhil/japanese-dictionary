package baddee.japanese_dictionary_services.search.services;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.kanji.KanjiCandidate;
import baddee.japanese_dictionary_services.kanji.KanjiSummary;
import baddee.japanese_dictionary_services.names.NameCandidate;
import baddee.japanese_dictionary_services.names.NameDetail;
import baddee.japanese_dictionary_services.names.NamesApi;
import baddee.japanese_dictionary_services.parsing.Deinflection;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.search.InputReport;
import baddee.japanese_dictionary_services.search.SearchHit;
import baddee.japanese_dictionary_services.search.SearchPageTooDeepException;
import baddee.japanese_dictionary_services.search.models.Candidate;
import baddee.japanese_dictionary_services.search.models.CandidateType;
import baddee.japanese_dictionary_services.search.models.InputKind;
import baddee.japanese_dictionary_services.search.models.Lang;
import baddee.japanese_dictionary_services.search.models.MatchTier;
import baddee.japanese_dictionary_services.search.models.SearchInput;
import baddee.japanese_dictionary_services.sentences.SentenceDetail;
import baddee.japanese_dictionary_services.sentences.SentencesApi;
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

	/** Entries looked at per deinflection candidate. */
	private static final int DEINFLECT_LOOKUP = 20;

	private final InputReader inputReader;
	private final ParsingApi parsing;
	private final VocabularyApi vocabulary;
	private final KanjiApi kanji;
	private final NamesApi names;
	private final SentencesApi sentences;

	SearchService(InputReader inputReader, ParsingApi parsing, VocabularyApi vocabulary, KanjiApi kanji, NamesApi names,
			SentencesApi sentences) {
		this.inputReader = inputReader;
		this.parsing = parsing;
		this.vocabulary = vocabulary;
		this.kanji = kanji;
		this.names = names;
		this.sentences = sentences;
	}

	/**
	 * @param typed the query, or null to list the words carrying {@code tags} (R7.5)
	 * @param tags JMdict POS or misc codes, all of which must match; non-empty means vocabulary only
	 */
	public SearchResult search(String typed, Lang lang, Set<CandidateType> types, List<String> tags, Pageable pageable) {
		long wanted = (long) (pageable.getPageNumber() + 1) * pageable.getPageSize();
		if (wanted > MAX_HITS) {
			throw new SearchPageTooDeepException(MAX_HITS);
		}
		int limit = (int) wanted;
		if (typed == null) {
			return listTagged(tags, limit, pageable);
		}
		SearchInput input = inputReader.read(typed, lang);

		Found found = collect(input, input.query(), types, tags, limit);
		List<String> alternativesTried = new ArrayList<>();
		if (found.candidates.isEmpty()) { // D120: alternatives only when the main spelling finds nothing
			for (String alternative : input.alternatives()) {
				alternativesTried.add(alternative);
				found.addAll(collect(input, alternative, types, tags, limit));
			}
		}

		return result(found, new RankingComparator(input.kind(), input.query()), pageable,
				new InputReport(input.typed(), input.inputType().name().toLowerCase(Locale.ROOT), input.query(),
						alternativesTried, input.offerEnglish() ? input.typed() : null, found.tried));
	}

	/** Tags only (R7.5): the vocabulary API's own order, common words first then id, sliced to the page. */
	private SearchResult listTagged(List<String> tags, int limit, Pageable pageable) {
		Page<VocabCandidate> listed = vocabulary.findCandidates("", tags, PageRequest.of(0, limit));
		List<Candidate> candidates = listed.getContent().stream().map(SearchService::vocabCandidate).toList();
		int from = (int) Math.min(pageable.getOffset(), candidates.size());
		List<Candidate> slice = candidates.subList(from, Math.min(from + pageable.getPageSize(), candidates.size()));
		Page<SearchHit> page = new PageImpl<>(load(slice, Map.of(), Map.of()), pageable, listed.getTotalElements());
		return new SearchResult(page, InputReport.none());
	}

	private SearchResult result(Found found, RankingComparator comparator, Pageable pageable, InputReport report) {
		List<Candidate> candidates = found.candidates;
		candidates.sort(comparator);
		int from = (int) Math.min(pageable.getOffset(), candidates.size());
		List<Candidate> slice = candidates.subList(from, Math.min(from + pageable.getPageSize(), candidates.size()));
		long total = Math.max(found.total, candidates.size());
		Page<SearchHit> page = new PageImpl<>(load(slice, found.kanjiById, found.sentenceById), pageable, total);
		return new SearchResult(page, report);
	}

	/** Asks each chosen module about one spelling; vocabulary also gets its deinflected forms (D119). */
	private Found collect(SearchInput input, String spelling, Set<CandidateType> types, List<String> tags, int limit) {
		Found found = new Found();
		if (types.contains(CandidateType.VOCABULARY)) {
			Page<VocabCandidate> direct = vocabulary.findCandidates(spelling, tags, PageRequest.of(0, limit));
			direct.forEach(c -> found.add(vocabCandidate(c)));
			found.total += direct.getTotalElements();
			if (input.kind() == InputKind.JAPANESE) {
				deinflect(spelling, tags, found);
			}
		}
		if (types.contains(CandidateType.KANJI)) {
			List<KanjiCandidate> hits = kanji.findCandidates(spelling, limit);
			for (KanjiCandidate c : hits) {
				KanjiSummary k = c.kanji();
				found.kanjiById.put(k.character(), k);
				found.add(new Candidate(CandidateType.KANJI, k.character(),
						c.exact() ? MatchTier.EXACT : MatchTier.PREFIX, k.frequency() != null, k.frequency()));
			}
			found.total += hits.size() < limit ? hits.size()
					: kanji.searchText(spelling, PageRequest.of(0, 1)).getTotalElements();
		}
		if (types.contains(CandidateType.NAMES)) {
			Page<NameCandidate> hits = names.findCandidates(spelling, PageRequest.of(0, limit));
			hits.forEach(c -> found.add(nameCandidate(c)));
			found.total += hits.getTotalElements();
		}
		if (types.contains(CandidateType.SENTENCES)) { // only when asked for (D159)
			Page<SentenceDetail> hits = sentences.searchText(spelling, PageRequest.of(0, limit));
			for (SentenceDetail s : hits) {
				found.sentenceById.put(s.id(), s);
				found.add(new Candidate(CandidateType.SENTENCES, String.valueOf(s.id()), sentenceTier(s, spelling), false, null));
			}
			found.total += hits.getTotalElements();
		}
		return found;
	}

	/**
	 * Keeps the deinflection candidates that exist in vocabulary as an exact match with a word class
	 * the candidate assumes (D119). Every candidate tried goes in the report.
	 */
	private void deinflect(String spelling, List<String> tags, Found found) {
		for (Deinflection d : parsing.deinflect(spelling)) {
			if (d.chain().isEmpty()) {
				continue; // the input itself, already searched
			}
			String posTag = d.wordClass().posTag();
			List<Long> ids = vocabulary.findCandidates(d.dictionaryForm(), tags, PageRequest.of(0, DEINFLECT_LOOKUP))
					.stream().filter(c -> vocabTier(c) == MatchTier.EXACT)
					.map(VocabCandidate::entSeq).toList();
			List<String> headwords = new ArrayList<>();
			for (VocabEntryDetail entry : vocabulary.findAllByEntSeq(ids)) {
				boolean matches = posTag != null && entry.senses().stream()
						.anyMatch(sense -> sense.partsOfSpeech().contains(posTag));
				if (matches) {
					headwords.add(entry.kanji().isEmpty() ? entry.readings().get(0) : entry.kanji().get(0));
					if (found.add(new Candidate(CandidateType.VOCABULARY, String.valueOf(entry.entSeq()),
							MatchTier.DEINFLECTED, entry.common(), null))) {
						found.total++; // an entry already collected is in the total already
					}
				}
			}
			found.tried.add(new InputReport.Tried(d.dictionaryForm(), d.chain(), posTag, headwords));
		}
	}

	/** Candidates collected for one search; a candidate seen twice keeps its better tier and counts once. */
	private static final class Found {
		final List<Candidate> candidates = new ArrayList<>();
		final Map<String, KanjiSummary> kanjiById = new HashMap<>();
		final Map<Long, SentenceDetail> sentenceById = new HashMap<>();
		final List<InputReport.Tried> tried = new ArrayList<>();
		long total;

		/** @return true if the candidate is new, false if it was already collected */
		boolean add(Candidate c) {
			for (int i = 0; i < candidates.size(); i++) {
				Candidate old = candidates.get(i);
				if (old.type() == c.type() && old.id().equals(c.id())) {
					if (c.tier().compareTo(old.tier()) < 0) {
						candidates.set(i, c);
					}
					return false;
				}
			}
			candidates.add(c);
			return true;
		}

		void addAll(Found other) {
			total += other.total;
			for (Candidate c : other.candidates) {
				if (!add(c)) {
					total--; // seen before, so already counted
				}
			}
			kanjiById.putAll(other.kanjiById);
			sentenceById.putAll(other.sentenceById);
			tried.addAll(other.tried);
		}
	}

	private List<SearchHit> load(List<Candidate> slice, Map<String, KanjiSummary> kanjiById,
			Map<Long, SentenceDetail> sentenceById) {
		Map<CandidateType, List<Long>> ids = new EnumMap<>(CandidateType.class);
		for (Candidate c : slice) {
			if (c.type() == CandidateType.VOCABULARY || c.type() == CandidateType.NAMES) {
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
				case SENTENCES -> sentenceById.get(Long.valueOf(c.id()));
			};
			if (result != null) { // an id in Elasticsearch but not in Postgres is skipped
				hits.add(new SearchHit(c.type(), result));
			}
		}
		return hits;
	}

	private static Candidate vocabCandidate(VocabCandidate c) {
		return new Candidate(CandidateType.VOCABULARY, String.valueOf(c.entSeq()), vocabTier(c), c.common(), null);
	}

	private static Candidate nameCandidate(NameCandidate c) {
		return new Candidate(CandidateType.NAMES, String.valueOf(c.entSeq()), nameTier(c), false, null);
	}

	/** Explicit, so a renamed or added tier in {@code vocabulary} fails to compile here. */
	private static MatchTier vocabTier(VocabCandidate c) {
		return switch (c.tier()) {
			case EXACT -> MatchTier.EXACT;
			case PREFIX -> MatchTier.PREFIX;
			case PARTIAL -> MatchTier.PARTIAL;
		};
	}

	/**
	 * Tier of a sentence for the query: the whole text equals it (EXACT), starts with it (PREFIX) or
	 * only contains it (PARTIAL), on the Japanese or the English text, ignoring case (D159).
	 */
	private static MatchTier sentenceTier(SentenceDetail s, String query) {
		String q = query.strip().toLowerCase(Locale.ROOT);
		MatchTier best = MatchTier.PARTIAL;
		for (String text : new String[] { s.japanese(), s.english() }) {
			if (text == null) {
				continue;
			}
			String t = text.strip().toLowerCase(Locale.ROOT);
			if (t.equals(q)) {
				return MatchTier.EXACT;
			}
			if (t.startsWith(q)) {
				best = MatchTier.PREFIX;
			}
		}
		return best;
	}

	/** Explicit, so a renamed or added tier in {@code names} fails to compile here. */
	private static MatchTier nameTier(NameCandidate c) {
		return switch (c.tier()) {
			case EXACT -> MatchTier.EXACT;
			case PREFIX -> MatchTier.PREFIX;
			case PARTIAL -> MatchTier.PARTIAL;
		};
	}
}
