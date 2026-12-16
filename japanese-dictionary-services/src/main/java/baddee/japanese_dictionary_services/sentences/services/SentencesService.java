package baddee.japanese_dictionary_services.sentences.services;

import java.util.List;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.parsing.ParsedWord;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.sentences.SentenceDetail;
import baddee.japanese_dictionary_services.sentences.SentenceSegment;
import baddee.japanese_dictionary_services.sentences.SentenceWithSegments;
import baddee.japanese_dictionary_services.sentences.SentencesApi;
import baddee.japanese_dictionary_services.sentences.integration.SentenceSearchClient;

/**
 * Implements {@link SentencesApi}: Elasticsearch picks and orders the ids, Postgres supplies the text.
 * The search call runs outside any transaction, so it holds no database connection.
 */
@Service
public class SentencesService implements SentencesApi {

	private final SentenceSearchClient searchClient;
	private final SentenceReader reader;

	private final ParsingApi parsing;

	public SentencesService(SentenceSearchClient searchClient, SentenceReader reader, ParsingApi parsing) {
		this.searchClient = searchClient;
		this.reader = reader;
		this.parsing = parsing;
	}

	@Override
	public Optional<SentenceDetail> findById(long id) {
		return reader.findById(id);
	}

	@Override
	public List<SentenceDetail> findAllById(List<Long> ids) {
		return reader.findAllById(ids);
	}

	@Override
	public Optional<SentenceWithSegments> findWithSegmentsById(long id) {
		return reader.findById(id).map(s -> new SentenceWithSegments(s.id(), s.japanese(), s.english(),
				parsing.parse(s.japanese()).stream().map(this::link).toList()));
	}

	private SentenceSegment link(ParsedWord word) {
		return new SentenceSegment(word.surface(), word.dictionaryForm(), word.reading(), word.entSeq(),
				word.furigana());
	}

	@Override
	public Page<SentenceDetail> findByHeadword(String headword, Pageable pageable) {
		return withText(searchClient.findIdsByHeadword(headword, pageable));
	}

	@Override
	public Page<SentenceDetail> searchText(String text, Pageable pageable) {
		return withText(searchClient.findIdsByText(text, pageable));
	}

	/** The page of ids from search, with each sentence's text read from Postgres, keeping the page and total. */
	private Page<SentenceDetail> withText(Page<Long> ids) {
		return new PageImpl<>(reader.findAllById(ids.getContent()), ids.getPageable(), ids.getTotalElements());
	}
}
