package baddee.japanese_dictionary_services.lists;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** One list entry to export: its type and its id as text (a kanji character, or an {@code ent_seq} or sentence id). */
public record ExportEntry(@NotNull EntryType type, @NotBlank String id) {
}
