package baddee.japanese_dictionary_services.vocabulary.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import baddee.japanese_dictionary_services.vocabulary.models.VocabEntry;

/**
 * Read-only access to vocabulary entries in Postgres. It extends {@link Repository}, not
 * {@code JpaRepository}, so no {@code save}/{@code delete} exists (the updater is the only
 * writer).
 *
 * <p>Readings, senses and their glosses/tags are lazy and batch-loaded (see
 * {@link VocabEntry}), so call these inside a read-only transaction and map to DTOs there.
 */
public interface VocabularyRepository extends Repository<VocabEntry, Long> {

	/** One entry for the detail endpoint. */
	Optional<VocabEntry> findByEntSeq(Long entSeq);

	/**
	 * Entries for a set of ids, e.g. the ES candidates of one page. The result order is
	 * <b>not</b> the order of {@code entSeqs}; the caller reorders. Missing ids are skipped.
	 */
	List<VocabEntry> findByEntSeqIn(Collection<Long> entSeqs);

	/** Every part-of-speech and misc code in the data, for validating a {@code tags} filter. */
	@Query(value = "select pos from sense_pos union select misc from sense_misc", nativeQuery = true)
	List<String> findAllTagCodes();

	/** Active common entries (not retired). */
	@Query(value = "select count(*) from vocab_entry where common = true and retired_at is null", nativeQuery = true)
	long countActiveCommon();

	/** The id of the active common entry at this zero-based position in id order. */
	@Query(value = "select ent_seq from vocab_entry where common = true and retired_at is null "
			+ "order by ent_seq offset :index limit 1", nativeQuery = true)
	Optional<Long> findActiveCommonEntSeqAt(@org.springframework.data.repository.query.Param("index") long index);

	/** A segment row of {@code furigana_segment}. */
	interface FuriganaRow {
		String getWriting();

		String getReading();

		String getText();

		String getSegmentReading();
	}

	/** Segments of every stored (writing, reading) pair of these writings, in segment order. */
	@Query(value = "select writing as writing, reading as reading, text as text, segment_reading as segmentReading "
			+ "from furigana_segment where writing in (:writings) order by writing, reading, position",
			nativeQuery = true)
	List<FuriganaRow> findFuriganaRows(@org.springframework.data.repository.query.Param("writings") Collection<String> writings);

	/** An entry id and whether it is common: the columns a tag-list row needs. */
	interface EntryFlag {
		Long getEntSeq();

		Boolean getCommon();
	}

	/** Active entries with a sense tagged with this JMdict {@code <field>} code, common first, then by id (R8.3). */
	@Query(value = "select e.ent_seq as entSeq, e.common as common from vocab_entry e where e.retired_at is null "
			+ "and exists (select 1 from sense s join sense_field f on f.sense_id = s.id "
			+ "where s.ent_seq = e.ent_seq and f.field = :code) order by e.common desc, e.ent_seq",
			countQuery = "select count(*) from vocab_entry e where e.retired_at is null "
					+ "and exists (select 1 from sense s join sense_field f on f.sense_id = s.id "
					+ "where s.ent_seq = e.ent_seq and f.field = :code)",
			nativeQuery = true)
	org.springframework.data.domain.Page<EntryFlag> findActiveByField(
			@org.springframework.data.repository.query.Param("code") String code,
			org.springframework.data.domain.Pageable pageable);

	/** Like {@link #findActiveByField} for a {@code <dial>} code. */
	@Query(value = "select e.ent_seq as entSeq, e.common as common from vocab_entry e where e.retired_at is null "
			+ "and exists (select 1 from sense s join sense_dial d on d.sense_id = s.id "
			+ "where s.ent_seq = e.ent_seq and d.dial = :code) order by e.common desc, e.ent_seq",
			countQuery = "select count(*) from vocab_entry e where e.retired_at is null "
					+ "and exists (select 1 from sense s join sense_dial d on d.sense_id = s.id "
					+ "where s.ent_seq = e.ent_seq and d.dial = :code)",
			nativeQuery = true)
	org.springframework.data.domain.Page<EntryFlag> findActiveByDial(
			@org.springframework.data.repository.query.Param("code") String code,
			org.springframework.data.domain.Pageable pageable);

	/** Active entries at this JLPT level (1 = N1 ... 5 = N5). */
	@Query(value = "select count(*) from vocab_entry where jlpt = :level and retired_at is null", nativeQuery = true)
	long countActiveByJlpt(@org.springframework.data.repository.query.Param("level") int level);

	/** One page of the active entries at this JLPT level, in id order: each row is {ent_seq, common}. */
	@Query(value = "select ent_seq, coalesce(common, false) from vocab_entry where jlpt = :level and retired_at is null "
			+ "order by ent_seq offset :offset limit :limit", nativeQuery = true)
	List<Object[]> findActiveByJlpt(@org.springframework.data.repository.query.Param("level") int level,
			@org.springframework.data.repository.query.Param("offset") long offset,
			@org.springframework.data.repository.query.Param("limit") int limit);
}
