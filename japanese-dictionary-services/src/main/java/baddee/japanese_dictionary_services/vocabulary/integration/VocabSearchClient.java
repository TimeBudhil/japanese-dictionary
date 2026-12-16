package baddee.japanese_dictionary_services.vocabulary.integration;

import java.util.List;
import java.util.Set;

import co.elastic.clients.elasticsearch._types.SortOptions;
import co.elastic.clients.elasticsearch._types.SortOrder;
import co.elastic.clients.elasticsearch._types.mapping.FieldType;
import co.elastic.clients.elasticsearch._types.query_dsl.Operator;
import co.elastic.clients.elasticsearch._types.query_dsl.Query;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHit;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.stereotype.Component;

import baddee.japanese_dictionary_services.vocabulary.MatchTier;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.VocabPageTooDeepException;

/**
 * Searches the {@code vocab} index for candidates and tags each with a {@link MatchTier}.
 * Read-only: it only calls {@code search}.
 *
 * <p>One {@code bool} query with three named {@code should} clauses:
 * <ul>
 * <li>{@code exact}: {@code term} on {@code kanji} or {@code readings}, a reading in either kana
 * script ({@code readings.kana}) or a gloss that is exactly the query ({@code glosses.exact}),
 * constant score 1000.</li>
 * <li>{@code prefix}: {@code prefix} on {@code kanji} or {@code readings}, constant score 100.</li>
 * <li>{@code partial}: {@code match} on {@code glosses} (all words), or on the kuromoji
 * {@code kanji.tokenized} and {@code readings.tokenized}; normal BM25 score.</li>
 * </ul>
 * The tier comes from the hit's matched query names (best one wins), so it is always right.
 * The <b>order</b> is by score, then {@code common}, then {@code id} (unique, for stable paging): the large constant scores keep exact
 * before prefix before gloss hits in practice, but a very high gloss score could in theory pass
 * a prefix hit. The {@code search} module re-ranks by tier anyway (D17).
 *
 */
@Component
public class VocabSearchClient {

	static final String EXACT = "exact";
	static final String PREFIX = "prefix";
	static final String PARTIAL = "partial";

	private static final float EXACT_BOOST = 1000f;
	private static final float PREFIX_BOOST = 100f;

	/** Elasticsearch's default {@code index.max_result_window}; the updater does not change it. */
	static final int MAX_RESULT_WINDOW = 10_000;

	private final ElasticsearchOperations operations;

	public VocabSearchClient(ElasticsearchOperations operations) {
		this.operations = operations;
	}

	/**
	 * Candidates for {@code query}, one page at a time, narrowed to words carrying every tag (AND,
	 * none means no narrowing), each matched as a part-of-speech or misc code (R7.5). With a blank
	 * query and tags it lists the tagged words, tier {@code EXACT} (a filter, not a ranked
	 * search). Blank query and no tags is an empty page (whatever the page). Any {@code Sort} on
	 * {@code pageable} is ignored: the order is always best first (D36).
	 *
	 * @throws VocabPageTooDeepException if the page ends past the first 10,000 hits
	 */
	public Page<VocabCandidate> findCandidates(String query, List<String> tags, Pageable pageable) {
		String text = query == null ? "" : query.strip();
		if (text.isEmpty() && tags.isEmpty()) {
			return Page.empty(pageable);
		}
		if (pageable.getOffset() + pageable.getPageSize() > MAX_RESULT_WINDOW) {
			throw new VocabPageTooDeepException(MAX_RESULT_WINDOW);
		}
		// Page number and size only: a caller's Sort would be added after ours and break the order.
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());

		NativeQuery request = bestFirst(withTags(text.isEmpty() ? null : candidateQuery(text), tags), page);

		SearchHits<VocabDocument> hits = operations.search(request, VocabDocument.class);
		List<VocabCandidate> candidates = hits.getSearchHits().stream()
				.map(hit -> text.isEmpty()
						? new VocabCandidate(Long.parseLong(hit.getId()), MatchTier.EXACT, hit.getContent().isCommon())
						: toCandidate(hit))
				.toList();
		return new PageImpl<>(candidates, page, hits.getTotalHits());
	}

	/**
	 * The best exact match of each form, from one multi-search round trip: the first hit of each
	 * form's ranked candidates when its tier is {@code EXACT}. A form with no exact match is absent.
	 */
	public java.util.Map<String, Long> findExactEntSeqs(java.util.Collection<String> forms) {
		List<String> distinct = forms.stream().filter(f -> f != null && !f.isBlank()).map(String::strip).distinct()
				.toList();
		if (distinct.isEmpty()) {
			return java.util.Map.of();
		}
		List<NativeQuery> requests = distinct.stream()
				.map(form -> bestFirst(withTags(candidateQuery(form), List.of()), PageRequest.of(0, 1)))
				.toList();
		List<SearchHits<VocabDocument>> results = operations.multiSearch(requests, VocabDocument.class);
		java.util.Map<String, Long> found = new java.util.LinkedHashMap<>();
		for (int i = 0; i < distinct.size(); i++) {
			String form = distinct.get(i);
			results.get(i).getSearchHits().stream().findFirst().map(VocabSearchClient::toCandidate)
					.filter(c -> c.tier() == MatchTier.EXACT)
					.ifPresent(c -> found.put(form, c.entSeq()));
		}
		return found;
	}

	/**
	 * Every exact match (up to 10) of each form, from one multi-search round trip, best first (score, common,
	 * id). A form with no exact match is absent.
	 */
	public java.util.Map<String, List<VocabCandidate>> findExactCandidates(java.util.Collection<String> forms) {
		List<String> distinct = forms.stream().filter(f -> f != null && !f.isBlank()).map(String::strip).distinct()
				.toList();
		if (distinct.isEmpty()) {
			return java.util.Map.of();
		}
		List<NativeQuery> requests = distinct.stream()
				.map(form -> bestFirst(withTags(candidateQuery(form), List.of()), PageRequest.of(0, 10))).toList();
		List<SearchHits<VocabDocument>> results = operations.multiSearch(requests, VocabDocument.class);
		java.util.Map<String, List<VocabCandidate>> found = new java.util.LinkedHashMap<>();
		for (int i = 0; i < distinct.size(); i++) {
			List<VocabCandidate> exact = results.get(i).getSearchHits().stream().map(VocabSearchClient::toCandidate)
					.filter(c -> c.tier() == MatchTier.EXACT).toList();
			if (!exact.isEmpty()) {
				found.put(distinct.get(i), exact);
			}
		}
		return found;
	}

	/** Orders best first: score, then common, then id (unique, so pages are stable); unmappedType: no error on an empty index. */
	private static NativeQuery bestFirst(Query query, Pageable page) {
		return NativeQuery.builder()
				.withQuery(query)
				.withSort(
						SortOptions.of(s -> s.score(sc -> sc.order(SortOrder.Desc))),
						SortOptions.of(s -> s.field(f -> f.field(VocabDocument.COMMON).order(SortOrder.Desc))),
						SortOptions.of(s -> s.field(f -> f.field(VocabDocument.ID_KEYWORD)
								.order(SortOrder.Asc).unmappedType(FieldType.Keyword))))
				.withPageable(page)
				.withTrackTotalHits(true)
				.build();
	}

	/**
	 * Active words whose kanji writing contains {@code kanji}, common first then by id (R1.5).
	 * Retired entries are not in the index (D76), so they are never found. The tier is always
	 * {@code EXACT}: it is a filter, not a ranked search.
	 *
	 * @throws VocabPageTooDeepException if the page ends past the first 10,000 hits
	 */
	public Page<VocabCandidate> findContainingKanji(String kanji, Pageable pageable) {
		String text = kanji == null ? "" : kanji.strip();
		if (text.isEmpty()) {
			return Page.empty(pageable);
		}
		if (pageable.getOffset() + pageable.getPageSize() > MAX_RESULT_WINDOW) {
			throw new VocabPageTooDeepException(MAX_RESULT_WINDOW);
		}
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
		NativeQuery request = NativeQuery.builder()
				.withQuery(containsKanjiQuery(text))
				.withSort(
						SortOptions.of(s -> s.field(f -> f.field(VocabDocument.COMMON).order(SortOrder.Desc))),
						SortOptions.of(s -> s.field(f -> f.field(VocabDocument.ID_KEYWORD)
								.order(SortOrder.Asc).unmappedType(FieldType.Keyword))))
				.withPageable(page)
				.withTrackTotalHits(true)
				.build();
		SearchHits<VocabDocument> hits = operations.search(request, VocabDocument.class);
		List<VocabCandidate> candidates = hits.getSearchHits().stream()
				.map(hit -> new VocabCandidate(Long.parseLong(hit.getId()), MatchTier.EXACT,
						hit.getContent().isCommon()))
				.toList();
		return new PageImpl<>(candidates, page, hits.getTotalHits());
	}

	/**
	 * Active common words, by id (R8.2). Tier is always {@code EXACT}: a filter, not a ranked search.
	 *
	 * @throws VocabPageTooDeepException if the page ends past the first 10,000 hits
	 */
	public Page<VocabCandidate> findCommon(Pageable pageable) {
		if (pageable.getOffset() + pageable.getPageSize() > MAX_RESULT_WINDOW) {
			throw new VocabPageTooDeepException(MAX_RESULT_WINDOW);
		}
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
		NativeQuery request = NativeQuery.builder()
				.withQuery(Query.of(q -> q.term(t -> t.field(VocabDocument.COMMON).value(true))))
				.withSort(SortOptions.of(s -> s.field(f -> f.field(VocabDocument.ID_KEYWORD)
						.order(SortOrder.Asc).unmappedType(FieldType.Keyword))))
				.withPageable(page)
				.withTrackTotalHits(true)
				.build();
		SearchHits<VocabDocument> hits = operations.search(request, VocabDocument.class);
		List<VocabCandidate> candidates = hits.getSearchHits().stream()
				.map(hit -> new VocabCandidate(Long.parseLong(hit.getId()), MatchTier.EXACT, true))
				.toList();
		return new PageImpl<>(candidates, page, hits.getTotalHits());
	}

	/** A wildcard on the kanji writings; {@code \\}, {@code *} and {@code ?} in the input are escaped. */
	static Query containsKanjiQuery(String kanji) {
		String escaped = kanji.replace("\\", "\\\\").replace("*", "\\*").replace("?", "\\?");
		return Query.of(q -> q.wildcard(w -> w.field(VocabDocument.KANJI).value("*" + escaped + "*")));
	}

	/** {@code ranked} (may be null) plus one filter per tag: the code is in {@code pos} or {@code misc}. */
	static Query withTags(Query ranked, List<String> tags) {
		return Query.of(q -> q.bool(b -> {
			if (ranked != null) {
				b.must(ranked);
			}
			for (String tag : tags) {
				b.filter(f -> f.bool(o -> o
						.should(t -> t.term(term -> term.field(VocabDocument.POS).value(tag)))
						.should(t -> t.term(term -> term.field(VocabDocument.MISC).value(tag)))
						.minimumShouldMatch("1")));
			}
			return b;
		}));
	}

	static Query candidateQuery(String text) {
		return Query.of(q -> q.bool(b -> b
				.should(s -> s.constantScore(c -> c
						.queryName(EXACT)
						.boost(EXACT_BOOST)
						.filter(f -> f.bool(o -> o
								.should(t -> t.term(term -> term.field(VocabDocument.KANJI).value(text)))
								.should(t -> t.term(term -> term.field(VocabDocument.READINGS).value(text)))
								// the same reading in the other kana script (analyzer-folded)
								.should(t -> t.match(m -> m.field(VocabDocument.READINGS_KANA).query(text)))
								// a gloss that is the query once both lose a leading "to ", a trailing
								// parenthetical and letter case; the normalizer also runs on the query (R1.4)
								.should(t -> t.term(term -> term.field(VocabDocument.GLOSSES_EXACT).value(text)))))))
				.should(s -> s.constantScore(c -> c
						.queryName(PREFIX)
						.boost(PREFIX_BOOST)
						.filter(f -> f.bool(o -> o
								.should(p -> p.prefix(pre -> pre.field(VocabDocument.KANJI).value(text)))
								.should(p -> p.prefix(pre -> pre.field(VocabDocument.READINGS).value(text)))))))
				.should(s -> s.match(m -> m
						.queryName(PARTIAL)
						.field(VocabDocument.GLOSSES)
						.query(text)
						.operator(Operator.And)))
				// Japanese tokens: a conjugated or variant form matches by its kuromoji base form (R1.4)
				.should(s -> s.match(m -> m
						.queryName(PARTIAL)
						.field(VocabDocument.KANJI_TOKENIZED)
						.query(text)
						.operator(Operator.And)))
				.should(s -> s.match(m -> m
						.queryName(PARTIAL)
						.field(VocabDocument.READINGS_TOKENIZED)
						.query(text)
						.operator(Operator.And)))
				.minimumShouldMatch("1")));
	}

	private static VocabCandidate toCandidate(SearchHit<VocabDocument> hit) {
		return new VocabCandidate(
				Long.parseLong(hit.getId()),
				tierOf(hit.getMatchedQueries().keySet()),
				hit.getContent().isCommon());
	}

	/** The best tier among the named clauses a hit matched. */
	static MatchTier tierOf(Set<String> matchedQueries) {
		if (matchedQueries.contains(EXACT)) {
			return MatchTier.EXACT;
		}
		if (matchedQueries.contains(PREFIX)) {
			return MatchTier.PREFIX;
		}
		return MatchTier.PARTIAL;
	}
}
