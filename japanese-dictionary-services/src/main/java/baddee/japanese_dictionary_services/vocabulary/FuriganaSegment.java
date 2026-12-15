package baddee.japanese_dictionary_services.vocabulary;

/**
 * One run of a written form with the kana to show above it (D156). {@code reading} is null for a run
 * that needs none (okurigana, kana).
 */
public record FuriganaSegment(String text, String reading) {
}
