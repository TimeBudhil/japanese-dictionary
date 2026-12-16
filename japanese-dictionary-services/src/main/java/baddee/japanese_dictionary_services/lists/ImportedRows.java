package baddee.japanese_dictionary_services.lists;

import java.util.List;

/**
 * What {@code POST /api/v1/lists/import} returns (D171): the header cells (empty when the file has no
 * {@code type,id} header, as with an Anki deck) and the data rows. Nothing is stored.
 */
public record ImportedRows(List<String> header, List<ImportedRow> rows) {

	/** At most this many data rows are accepted (R19.3, D168). */
	public static final int MAX_ROWS = 50_000;
}
