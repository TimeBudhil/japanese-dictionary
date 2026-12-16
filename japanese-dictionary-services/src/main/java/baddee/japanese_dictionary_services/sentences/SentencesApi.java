package baddee.japanese_dictionary_services.sentences;

import java.util.List;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * The sentences module's public API (D9, D10). Other modules (mainly {@code search}) use only this
 * interface and the types next to it, never the module's sub-packages.
 */
public interface SentencesApi {

	/** One sentence by id, retired ones included (D98), or empty if there is no such sentence. */
	Optional<SentenceDetail> findById(long id);

	/**
	 * Sentences for the given ids, retired ones included (D98), in the <b>same order</b> as
	 * {@code ids}. Unknown ids are skipped; repeated ids appear once (first position).
	 */
	List<SentenceDetail> findAllById(List<Long> ids);

	/**
	 * Active sentences whose index words list {@code headword}, paged: sentences marked as a good
	 * example of the word first, then shorter ones, then by id (D97). A blank headword returns an
	 * empty page. Any {@code Sort} on {@code pageable} is ignored.
	 *
	 * @throws SentencePageTooDeepException (400) if the page ends past the first 10,000 hits
	 */
	Page<SentenceDetail> findByHeadword(String headword, Pageable pageable);

	/**
	 * One sentence by id with its words from sentence splitting, each linked to a vocab entry by
	 * dictionary form when one matches (R4.5, D118). Retired sentences are included (D98).
	 */
	Optional<SentenceWithSegments> findWithSegmentsById(long id);

	/**
	 * Active sentences whose Japanese or English text matches {@code text}, paged, on the default
	 * analyzers (D98): phrase match on Japanese, word match on English, best score first, then by
	 * id. Retired sentences have no search document, so they never appear (D131). A blank text
	 * returns an empty page.
	 *
	 * @throws SentencePageTooDeepException (400) if the page ends past the first 10,000 hits
	 */
	Page<SentenceDetail> searchText(String text, Pageable pageable);
}
