package baddee.japanese_dictionary_services.sentences.services;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import baddee.japanese_dictionary_services.sentences.SentenceDetail;
import baddee.japanese_dictionary_services.sentences.models.ExampleSentence;
import baddee.japanese_dictionary_services.sentences.repository.SentencesRepository;

/** Loads sentences from Postgres inside a read-only transaction and maps them to {@link SentenceDetail}. */
@Component
public class SentenceReader {

	private final SentencesRepository repository;

	public SentenceReader(SentencesRepository repository) {
		this.repository = repository;
	}

	@Transactional(readOnly = true)
	public Optional<SentenceDetail> findById(long id) {
		return repository.findById(id).map(SentenceReader::toDetail);
	}

	/** Same order as {@code ids}; ids with no row are skipped. */
	@Transactional(readOnly = true)
	public List<SentenceDetail> findAllById(List<Long> ids) {
		if (ids.isEmpty()) {
			return List.of();
		}
		Collection<Long> distinct = ids.stream().distinct().toList();
		Map<Long, ExampleSentence> byId = repository.findByIdIn(distinct).stream()
				.collect(Collectors.toMap(ExampleSentence::getId, Function.identity()));
		return distinct.stream().map(byId::get).filter(s -> s != null).map(SentenceReader::toDetail).toList();
	}

	private static SentenceDetail toDetail(ExampleSentence s) {
		return new SentenceDetail(s.getId(), s.getJapanese(), s.getEnglish());
	}
}
