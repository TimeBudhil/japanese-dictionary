package baddee.japanese_dictionary_services.sentences.integration;

import java.util.List;

import co.elastic.clients.elasticsearch._types.SortOptions;
import co.elastic.clients.elasticsearch._types.ScriptSortType;
import co.elastic.clients.elasticsearch._types.SortOrder;
import co.elastic.clients.elasticsearch._types.query_dsl.Query;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.stereotype.Component;

import baddee.japanese_dictionary_services.sentences.SentencePageTooDeepException;

/**
 * Finds sentence ids in the {@code example-sentence} index. Read-only: it only calls {@code search}.
 *
 * <p>By headword (D97): a filter on the {@code headwords} keyword array; the order is
 * good examples first (the headword is in {@code exampleFor}), then shorter Japanese text, then
 * numeric id. Retired sentences have no search document, so they never appear (D76).
 */
@Component
public class SentenceSearchClient {

	/** Elasticsearch's default {@code index.max_result_window}. */
	static final int MAX_RESULT_WINDOW = 10_000;

	private final ElasticsearchOperations operations;

	public SentenceSearchClient(ElasticsearchOperations operations) {
		this.operations = operations;
	}

	/** One page of sentence ids, best first, with the total hit count. */
	public Page<Long> findIdsByHeadword(String headword, Pageable pageable) {
		String word = headword == null ? "" : headword.strip();
		if (word.isEmpty()) {
			return Page.empty(pageable);
		}
		if (pageable.getOffset() + pageable.getPageSize() > MAX_RESULT_WINDOW) {
			throw new SentencePageTooDeepException(MAX_RESULT_WINDOW);
		}
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());

		Query query = Query.of(q -> q.bool(b -> b
				.filter(f -> f.term(t -> t.field(SentenceDocument.HEADWORDS).value(word)))
				.should(s -> s.constantScore(c -> c
						.filter(f -> f.term(t -> t.field(SentenceDocument.EXAMPLE_FOR).value(word)))
						.boost(1f)))));

		NativeQuery request = NativeQuery.builder()
				.withQuery(query)
				.withSort(
						SortOptions.of(s -> s.score(sc -> sc.order(SortOrder.Desc))),
						SortOptions.of(s -> s.script(sc -> sc.type(ScriptSortType.Number)
								.order(SortOrder.Asc)
								.script(sr -> sr.source(src -> src.scriptString(
										"params._source.japanese == null ? 0 : params._source.japanese.length()"))))),
						SortOptions.of(s -> s.script(sc -> sc.type(ScriptSortType.Number)
								.order(SortOrder.Asc)
								.script(sr -> sr.source(src -> src.scriptString("Long.parseLong(doc['" + SentenceDocument.ID_KEYWORD + "'].value)"))))))
				.withPageable(page)
				.withTrackTotalHits(true)
				.build();

		return run(request, page);
	}

	/**
	 * One page of sentence ids matching the text (D158): {@code match_phrase} on the kuromoji
	 * {@code japanese.tokenized} field, {@code match} on the stemmed {@code english.tokenized}
	 * field, best score first, then numeric id.
	 */
	public Page<Long> findIdsByText(String text, Pageable pageable) {
		String q = text == null ? "" : text.strip();
		if (q.isEmpty()) {
			return Page.empty(pageable);
		}
		if (pageable.getOffset() + pageable.getPageSize() > MAX_RESULT_WINDOW) {
			throw new SentencePageTooDeepException(MAX_RESULT_WINDOW);
		}
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
		Query query = Query.of(x -> x.bool(b -> b
				.should(s -> s.matchPhrase(m -> m.field(SentenceDocument.JAPANESE_TOKENIZED).query(q)))
				.should(s -> s.match(m -> m.field(SentenceDocument.ENGLISH_TOKENIZED).query(q)))
				.minimumShouldMatch("1")));
		NativeQuery request = NativeQuery.builder()
				.withQuery(query)
				.withSort(
						SortOptions.of(s -> s.score(sc -> sc.order(SortOrder.Desc))),
						SortOptions.of(s -> s.script(sc -> sc.type(ScriptSortType.Number)
								.order(SortOrder.Asc)
								.script(sr -> sr.source(src -> src.scriptString("Long.parseLong(doc['" + SentenceDocument.ID_KEYWORD + "'].value)"))))))
				.withPageable(page)
				.withTrackTotalHits(true)
				.build();
		return run(request, page);
	}

	private Page<Long> run(NativeQuery request, Pageable page) {
		SearchHits<SentenceDocument> hits = operations.search(request, SentenceDocument.class);
		List<Long> ids = hits.getSearchHits().stream().map(h -> Long.parseLong(h.getId())).toList();
		return new PageImpl<>(ids, page, hits.getTotalHits());
	}
}
