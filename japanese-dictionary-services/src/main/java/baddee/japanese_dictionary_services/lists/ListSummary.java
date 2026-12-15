package baddee.japanese_dictionary_services.lists;

/**
 * One line of the catalogue (R8.1).
 *
 * @param slug the list's id in the URL, such as {@code slang} (D160)
 * @param title a readable name
 * @param kind the shape of the list's entries
 */
public record ListSummary(String slug, String title, ListKind kind) {
}
