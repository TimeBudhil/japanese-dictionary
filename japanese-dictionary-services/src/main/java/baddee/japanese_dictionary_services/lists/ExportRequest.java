package baddee.japanese_dictionary_services.lists;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

/**
 * Body of {@code POST /api/v1/lists/export} (D171): the entries in list order and, per entry type, the
 * fields to write. For {@code apkg}, {@code backFields} names the chosen fields that go on the back of
 * the card (the rest go on the front); it is ignored by CSV and TSV. Nothing is stored. At most 50,000 entries (D168).
 */
public record ExportRequest(
		@NotNull ExportFormat format,
		@NotNull @Size(max = ExportRequest.MAX_ENTRIES) List<@NotNull @Valid ExportEntry> entries,
		@NotNull Map<EntryType, List<String>> fields,
		Map<EntryType, List<String>> backFields) {

	public static final int MAX_ENTRIES = 50_000;

	public ExportRequest(ExportFormat format, List<ExportEntry> entries, Map<EntryType, List<String>> fields) {
		this(format, entries, fields, Map.of());
	}

	@Override
	public Map<EntryType, List<String>> backFields() {
		return backFields == null ? Map.of() : backFields;
	}
}
