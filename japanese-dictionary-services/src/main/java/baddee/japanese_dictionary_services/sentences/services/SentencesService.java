package baddee.japanese_dictionary_services.sentences.services;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.sentences.SentenceDetail;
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

	public SentencesService(SentenceSearchClient searchClient, SentenceReader reader) {
		this.searchClient = searchClient;
		this.reader = reader;
	}

	@Override
	public Optional<SentenceDetail> findById(long id) {
		return reader.findById(id);
	}

	@Override
	public Page<SentenceDetail> findByHeadword(String headword, Pageable pageable) {
		Page<Long> ids = searchClient.findIdsByHeadword(headword, pageable);
		List<SentenceDetail> content = reader.findAllById(ids.getContent());
		return new PageImpl<>(content, ids.getPageable(), ids.getTotalElements());
	}

	@Override
	public Page<SentenceDetail> searchText(String text, Pageable pageable) {
		Page<Long> ids = searchClient.findIdsByText(text, pageable);
		List<SentenceDetail> content = reader.findAllById(ids.getContent());
		return new PageImpl<>(content, ids.getPageable(), ids.getTotalElements());
	}
}
