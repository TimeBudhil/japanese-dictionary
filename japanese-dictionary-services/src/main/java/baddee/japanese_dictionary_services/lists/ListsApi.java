package baddee.japanese_dictionary_services.lists;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;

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

	/**
	 * The word of the day: one common, non-retired word, the same for every caller on a UTC date,
	 * picked from the date alone with nothing stored (R10.1, D155). Empty if there are no common words.
	 */
	Optional<VocabCandidate> wordOfTheDay();

	/**
	 * The export file for these entries and fields, as bytes (UTF-8 with a BOM, header row), built from
	 * the dictionary and stored nowhere (R18.2, D171).
	 *
	 * @throws InvalidExportException (400) for an unknown field, a type with entries but no fields, or an id that does not fit its type
	 */
	byte[] export(ExportRequest request);

	/**
	 * Reads an uploaded CSV, TSV or Anki deck (.apkg) into rows and stores nothing (R19.1, D171). The format
	 * comes from the file name's extension.
	 *
	 * @throws InvalidImportException (400) for another extension, a malformed file or more than 50,000 rows
	 */
	ImportedRows importFile(String filename, byte[] content);
}
