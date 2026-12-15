package baddee.japanese_dictionary_services.sentences.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.repository.Repository;

import baddee.japanese_dictionary_services.sentences.models.ExampleSentence;

/** Read-only access to sentences in Postgres: no {@code save}/{@code delete} (the updater writes). */
public interface SentencesRepository extends Repository<ExampleSentence, Long> {

	/** Retired rows included (D98). */
	Optional<ExampleSentence> findById(Long id);

	/** Order is not the order of {@code ids}; the caller reorders. Missing ids are skipped. */
	List<ExampleSentence> findByIdIn(Collection<Long> ids);
}
