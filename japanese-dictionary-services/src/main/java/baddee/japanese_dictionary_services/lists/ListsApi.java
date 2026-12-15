package baddee.japanese_dictionary_services.lists;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/** The lists module's public API (D37): premade, read-only lists (D11). */
public interface ListsApi {

	/** Every list, in catalogue order. */
	List<ListSummary> catalogue();

	/**
	 * One page of the list with this slug, or empty if there is no such list. The entries'
	 * shape depends on the list's {@link ListKind} (word lists: {@code VocabCandidate}; kanji lists: {@code KanjiSummary}, D160).
	 *
	 * @throws baddee.japanese_dictionary_services.vocabulary.VocabPageTooDeepException (400) if the
	 *         page ends past the first 10,000 hits
	 */
	Optional<Page<?>> findPage(String slug, Pageable pageable);
}
