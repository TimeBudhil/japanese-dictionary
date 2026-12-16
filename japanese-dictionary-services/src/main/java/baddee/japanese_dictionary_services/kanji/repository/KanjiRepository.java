package baddee.japanese_dictionary_services.kanji.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import baddee.japanese_dictionary_services.kanji.models.Kanji;

/**
 * Read-only access to kanji in Postgres. It extends {@link Repository}, not
 * {@code JpaRepository}, so no {@code save}/{@code delete} exists (the updater is the only
 * writer).
 *
 * <p>"Active" means not retired and not a bare row ({@code codepoint} is null only on bare
 * rows). Searches return active kanji only (D76, D84).
 */
public interface KanjiRepository extends Repository<Kanji, String> {

	/** Any row, retired or bare included (D85). */
	Optional<Kanji> findByCharacter(String character);

	/** Rows among {@code characters}, retired and bare included, in no particular order. */
	List<Kanji> findByCharacterIn(Collection<String> characters);

	/** Active kanji among {@code characters}, in no particular order. */
	@Query("""
			select k from Kanji k
			where k.character in :characters and k.retiredAt is null and k.codepoint is not null""")
	List<Kanji> findActiveByCharacterIn(@Param("characters") Collection<String> characters);

	/**
	 * Active kanji that contain all of {@code radicals} (which must have no duplicates, size
	 * {@code radicalCount}), with optional exact filters (null = any). Order: D84. Two queries
	 * per page: this one and the count.
	 */
	@Query(value = """
			select k from Kanji k
			where k.retiredAt is null and k.codepoint is not null
			  and (:strokeCount is null or k.strokeCount = :strokeCount)
			  and (:grade is null or k.grade = :grade)
			  and (:joyo is null or coalesce(k.joyo, false) = :joyo)
			  and k.character in (
			    select k2.character from Kanji k2 join k2.radicals r
			    where r.character in :radicals
			    group by k2.character
			    having count(r) = :radicalCount)
			order by k.strokeCount asc nulls last, k.frequency asc nulls last, k.character asc""",
			countQuery = """
			select count(k) from Kanji k
			where k.retiredAt is null and k.codepoint is not null
			  and (:strokeCount is null or k.strokeCount = :strokeCount)
			  and (:grade is null or k.grade = :grade)
			  and (:joyo is null or coalesce(k.joyo, false) = :joyo)
			  and k.character in (
			    select k2.character from Kanji k2 join k2.radicals r
			    where r.character in :radicals
			    group by k2.character
			    having count(r) = :radicalCount)""")
	Page<Kanji> findActiveByAllRadicals(
			@Param("radicals") Collection<String> radicals,
			@Param("radicalCount") long radicalCount,
			@Param("strokeCount") Integer strokeCount,
			@Param("grade") Integer grade,
			@Param("joyo") Boolean joyo,
			Pageable pageable);

	/**
	 * Text search (D113): active kanji whose character is in {@code characters}, whose meaning
	 * equals {@code meaning} or starts with {@code meaningPattern}, or whose reading (with the
	 * '-' and '.' KanjiDic2 markers removed) is in {@code readings} or matches
	 * {@code readingRegex}. Tier 0 is a full match, tier 1 a prefix. Ordered tier, frequency
	 * (unranked last), character. The lists must not be empty; callers pass a placeholder.
	 */
	@Query(value = """
			select k.character as character,
			  case when k.character in (:characters)
			         or exists (select 1 from unnest(coalesce(k.meanings, '{}')) m where lower(m) = :meaning)
			         or exists (select 1 from unnest(coalesce(k.onyomi, '{}') || coalesce(k.kunyomi, '{}')) r
			                    where translate(r, '-.', '') in (:readings))
			       then 0 else 1 end as tier
			from kanji k
			where k.retired_at is null and k.codepoint is not null
			  and (k.character in (:characters)
			    or exists (select 1 from unnest(coalesce(k.meanings, '{}')) m
			               where lower(m) like :meaningPattern escape '\\')
			    or exists (select 1 from unnest(coalesce(k.onyomi, '{}') || coalesce(k.kunyomi, '{}')) r
			               where translate(r, '-.', '') ~ :readingRegex))
			order by tier, k.frequency asc nulls last, k.character""",
			countQuery = """
			select count(*) from kanji k
			where k.retired_at is null and k.codepoint is not null
			  and (k.character in (:characters)
			    or exists (select 1 from unnest(coalesce(k.meanings, '{}')) m
			               where lower(m) like :meaningPattern escape '\\')
			    or exists (select 1 from unnest(coalesce(k.onyomi, '{}') || coalesce(k.kunyomi, '{}')) r
			               where translate(r, '-.', '') ~ :readingRegex))""",
			nativeQuery = true)
	Page<TextMatch> searchText(
			@Param("characters") Collection<String> characters,
			@Param("meaning") String meaning,
			@Param("meaningPattern") String meaningPattern,
			@Param("readings") Collection<String> readings,
			@Param("readingRegex") String readingRegex,
			Pageable pageable);

	/**
	 * Active kanji for a premade list: each non-null criterion must hold ({@code joyoOnly} and
	 * {@code rankedOnly} only when true). Most frequent first (unranked last), then character.
	 */
	@Query(value = """
			select k from Kanji k
			where k.retiredAt is null and k.codepoint is not null
			  and (:grade is null or k.grade = :grade)
			  and (:jlpt is null or k.jlpt = :jlpt)
			  and (:joyoOnly = false or k.joyo = true)
			  and (:rankedOnly = false or k.frequency is not null)
			order by k.frequency asc nulls last, k.character asc""",
			countQuery = """
			select count(k) from Kanji k
			where k.retiredAt is null and k.codepoint is not null
			  and (:grade is null or k.grade = :grade)
			  and (:jlpt is null or k.jlpt = :jlpt)
			  and (:joyoOnly = false or k.joyo = true)
			  and (:rankedOnly = false or k.frequency is not null)""")
	Page<Kanji> findActiveForList(
			@Param("grade") Integer grade,
			@Param("jlpt") Integer jlpt,
			@Param("joyoOnly") boolean joyoOnly,
			@Param("rankedOnly") boolean rankedOnly,
			Pageable pageable);

	/**
	 * Every radical with its count of active kanji, ordered by stroke count.
	 * One query; radicals no active kanji contains have count 0.
	 */
	@Query("""
			select new baddee.japanese_dictionary_services.kanji.repository.RadicalCount(
			  r.character, r.strokeCount,
			  (select count(k) from Kanji k join k.radicals kr
			   where kr = r and k.retiredAt is null and k.codepoint is not null))
			from Radical r
			order by r.strokeCount asc nulls last, r.character asc""")
	List<RadicalCount> findAllRadicalCounts();

	/** How many of {@code radicals} exist as radical rows. */
	@Query("select count(r) from Radical r where r.character in :radicals")
	long countExistingRadicals(@Param("radicals") Collection<String> radicals);

	/**
	 * The radicals contained by active kanji that contain all of {@code selected} (distinct,
	 * size {@code selectedCount}), the selected ones included.
	 */
	@Query("""
			select distinct r.character from Kanji k join k.radicals r
			where k.retiredAt is null and k.codepoint is not null
			  and k.character in (
			    select k2.character from Kanji k2 join k2.radicals r2
			    where r2.character in :selected
			    group by k2.character
			    having count(r2) = :selectedCount)""")
	List<String> findRadicalsCombinableWith(
			@Param("selected") Collection<String> selected, @Param("selectedCount") long selectedCount);
}
