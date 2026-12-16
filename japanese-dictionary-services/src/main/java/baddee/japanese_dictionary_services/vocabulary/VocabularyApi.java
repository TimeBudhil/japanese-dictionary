package baddee.japanese_dictionary_services.vocabulary;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * The vocabulary module's public API (D37). Other modules (mainly {@code search}) use only
 * this interface and the types next to it, never the module's sub-packages.
 */
public interface VocabularyApi {

	/** One entry by JMdict id, or empty if there is no such entry. */
	Optional<VocabEntryDetail> findByEntSeq(long entSeq);

	/**
	 * Full entries for the given ids, in the <b>same order</b> as {@code entSeqs}. Unknown
	 * ids are skipped; repeated ids appear once (first position).
	 */
	List<VocabEntryDetail> findAllByEntSeq(List<Long> entSeqs);

	/**
	 * The best exact match of each form, in one call (D172): a form maps to the {@code ent_seq} of the
	 * top-ranked active entry whose kanji writing or reading equals it ({@link MatchTier#EXACT}, common
	 * first, then by id). A form with no exact match is absent. Repeated forms count once; blank forms
	 * are ignored.
	 */
	java.util.Map<String, Long> findExactEntSeqs(java.util.Collection<String> forms);

	/**
	 * Like {@link #findExactEntSeqs} but returns <b>every</b> active entry (up to 10 per form) whose kanji
	 * writing or reading equals the form, as full entries, in one batch call (D172). The caller chooses
	 * among them, for example by reading. Per form the entries are ordered common first, then by id. A form
	 * with no exact match is absent; blank forms are ignored.
	 */
	java.util.Map<String, List<VocabEntryDetail>> findExactEntries(java.util.Collection<String> forms);

	/**
	 * Search candidates for {@code query}, each with its {@link MatchTier}, ordered best first
	 * (see D36). A blank query returns an empty page. Any {@code Sort} on {@code pageable} is
	 * ignored. Does not touch Postgres.
	 *
	 * @throws VocabPageTooDeepException (400) if the page ends past the first 10,000 hits
	 */
	default Page<VocabCandidate> findCandidates(String query, Pageable pageable) {
		return findCandidates(query, List.of(), pageable);
	}

	/**
	 * {@link #findCandidates} with each candidate loaded as a full entry, same order and same
	 * paging. Used by {@code GET /api/v1/vocabulary?q=}.
	 *
	 * <p>Known quirk: an id in Elasticsearch but not in Postgres is skipped. On the <b>last</b>
	 * page, Spring's {@code PageImpl} then recomputes {@code totalElements} from the shorter
	 * content, so the total can drop by the number of skipped ids. It only happens when the
	 * two stores are out of sync.
	 *
	 * @throws VocabPageTooDeepException (400) if the page ends past the first 10,000 hits
	 */
	default Page<VocabEntryDetail> searchEntries(String query, Pageable pageable) {
		return searchEntries(query, List.of(), pageable);
	}

	/**
	 * Active words whose writing contains {@code kanji}, common words first, paged (R1.5).
	 * Retired entries have no search document, so they never appear. An empty or blank
	 * {@code kanji} returns an empty page.
	 *
	 * @throws VocabPageTooDeepException (400) if the page ends past the first 10,000 hits
	 */
	Page<VocabEntryDetail> searchEntriesContainingKanji(String kanji, Pageable pageable);

	/**
	 * {@link #findCandidates(String, Pageable)} narrowed to words carrying <b>every</b> tag in
	 * {@code tags} (AND), each a JMdict part-of-speech or misc code such as {@code sl} (R7.5,
	 * D124). With a blank {@code query} it lists the tagged words, common first, then by id. An
	 * empty {@code tags} behaves like the two-argument method. The codes are used as given: callers
	 * strip them and drop blanks first.
	 *
	 * @throws UnknownTagException (400) if a tag is not a code in the data
	 * @throws VocabPageTooDeepException (400) if the page ends past the first 10,000 hits
	 */
	Page<VocabCandidate> findCandidates(String query, List<String> tags, Pageable pageable);

	/** {@link #findCandidates(String, List, Pageable)} with each candidate loaded as a full entry. */
	Page<VocabEntryDetail> searchEntries(String query, List<String> tags, Pageable pageable);

	/**
	 * The active words JMdict marks as common, by id, paged (R8.2). Every candidate has tier
	 * {@code EXACT} (a filter, not a ranked search).
	 *
	 * @throws VocabPageTooDeepException (400) if the page ends past the first 10,000 hits
	 */
	Page<VocabCandidate> findCommonCandidates(Pageable pageable);

	/**
	 * The active words at JLPT {@code level} (1 = N1 ... 5 = N5, from OpenJLPT), by id, paged (R8.4).
	 * The level is not in Elasticsearch, so it is read from Postgres and has no 10,000-hit limit.
	 * Every candidate has tier {@code EXACT}. An unused level gives an empty page.
	 */
	Page<VocabCandidate> findByJlpt(int level, Pageable pageable);

	/** How many active (not retired) words JMdict marks as common. Read from Postgres. */
	long countCommon();

	/**
	 * The active common word at zero-based {@code index} in id order (the order of
	 * {@link #findCommonCandidates}), or empty if the index is out of range. Read from Postgres, so
	 * unlike paging it has no 10,000-hit limit.
	 */
	Optional<VocabCandidate> findCommonAt(long index);

	/**
	 * The stored furigana segments of one (writing, reading) pair, in order, or empty if the data
	 * lists none (R9.1, D156). Meant for reuse: a sentence looks up each of its word segments here
	 * (R9.2). A kana-only word has no stored pair, so it is empty here; only entry detail synthesizes
	 * its segment.
	 */
	Optional<List<FuriganaSegment>> findFurigana(String writing, String reading);

	/** Active words with a sense tagged with this JMdict {@code <field>} (subject) code such as {@code med}, common first, then by id (R8.3). Tier {@code EXACT}. An unused code gives an empty page. */
	Page<VocabCandidate> findByField(String code, Pageable pageable);

	/** Like {@link #findByField} for a {@code <dial>} (dialect) code such as {@code ksb} (R8.3). */
	Page<VocabCandidate> findByDialect(String code, Pageable pageable);
}
