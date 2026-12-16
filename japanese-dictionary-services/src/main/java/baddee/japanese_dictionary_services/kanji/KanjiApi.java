package baddee.japanese_dictionary_services.kanji;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * The kanji module's public API (D37). Other modules (mainly {@code search}) use only this
 * interface and the types next to it, never the module's sub-packages.
 *
 * <p>Lookups by character return any row that exists, retired kanji and bare rows included
 * (D76, D85). Searches never return either.
 */
public interface KanjiApi {

	/** One kanji (or bare radical form) by its character, or empty if there is no such row. */
	Optional<KanjiDetail> findByCharacter(String character);

	/**
	 * The rows for these characters, retired and bare ones included (D76, D85), in the <b>same
	 * order</b> as {@code characters}. Unknown characters are skipped; repeats appear once.
	 */
	List<KanjiDetail> findAllByCharacter(Collection<String> characters);

	/**
	 * The kanji that appear in {@code text}, in the order they first appear, each once.
	 * Characters with no active kanji row (kana, Latin, bare rows, retired kanji) are skipped.
	 */
	List<KanjiSummary> findInText(String text);

	/**
	 * Kanji containing <b>every</b> radical in {@code radicals}, narrowed by {@code filters},
	 * ordered by stroke count, then frequency (unranked last), then character (D84). Repeated
	 * radicals count once. An empty collection returns an empty page. Any {@code Sort} on
	 * {@code pageable} is ignored.
	 */
	Page<KanjiSummary> findByRadicals(Collection<String> radicals, KanjiFilters filters, Pageable pageable);

	/**
	 * Text search (D113): active kanji whose English meaning, on or kun reading (kana, or romaji
	 * converted through {@code normalization}) or character matches {@code query}. Exact matches
	 * come before prefix matches, then by frequency (unranked last), then by character. Any
	 * {@code Sort} on {@code pageable} is ignored. A blank query returns an empty page.
	 */
	Page<KanjiSummary> searchText(String query, Pageable pageable);

	/**
	 * The first {@code limit} results of {@link #searchText} with their match tier, for
	 * {@code search} to rank together with other types. Same order and exclusions.
	 */
	List<KanjiCandidate> findCandidates(String query, int limit);

	/**
	 * Active kanji with this KanjiDic2 grade, most frequent first (unranked last), then by
	 * character. Any {@code Sort} on {@code pageable} is ignored.
	 */
	Page<KanjiSummary> findByGrade(int grade, Pageable pageable);

	/** Active jōyō kanji, ordered as {@link #findByGrade}. */
	Page<KanjiSummary> findJoyo(Pageable pageable);

	/** Active kanji at this level of the old (pre-2010) 1-4 JLPT scale, ordered as {@link #findByGrade}. */
	Page<KanjiSummary> findByOldJlpt(int level, Pageable pageable);

	/** Active kanji that have a frequency rank, most frequent first, then by character. */
	Page<KanjiSummary> findRanked(Pageable pageable);

	/**
	 * All radicals grouped by stroke count (fewest first), each with the number of kanji that
	 * {@link #findByRadicals} would return for it alone. Each radical is marked available when an
	 * active kanji contains it together with every radical in {@code selected} (D191); with
	 * nothing selected that is {@code kanjiCount > 0}. Repeats in {@code selected} count once.
	 *
	 * @throws UnknownRadicalException if a selected radical is not a radical
	 */
	List<RadicalGroup> findRadicalGroups(Collection<String> selected);
}
