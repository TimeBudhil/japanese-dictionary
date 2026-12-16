package baddee.japanese_dictionary_services.lists;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

/**
 * Body of {@code POST /api/v1/lists/export} (D171): the entries in list order and, per entry type, the
 * fields to write. Nothing is stored. At most 50,000 entries (D168).
 */
public record ExportRequest(
		@NotNull ExportFormat format,
		@NotNull @Size(max = ExportRequest.MAX_ENTRIES) List<@NotNull @Valid ExportEntry> entries,
		@NotNull Map<EntryType, List<String>> fields) {

	public static final int MAX_ENTRIES = 50_000;
}
