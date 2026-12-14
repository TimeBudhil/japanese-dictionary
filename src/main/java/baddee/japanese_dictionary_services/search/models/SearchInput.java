package baddee.japanese_dictionary_services.search.models;

/**
 * The query as the modules should search it, and how it was read. Task 07 widens this with the
 * normalized form, the deinflected forms tried and the report.
 *
 * @param query the text sent to each module
 * @param kind whether the input reads as English or Japanese
 */
public record SearchInput(String query, InputKind kind) {
}
