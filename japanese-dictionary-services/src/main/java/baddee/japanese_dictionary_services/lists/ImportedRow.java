package baddee.japanese_dictionary_services.lists;

import java.util.List;

/** One data row of an imported file: its 1-based line in the file (for the import report, R19.2) and its cells. */
public record ImportedRow(int line, List<String> cells) {
}
