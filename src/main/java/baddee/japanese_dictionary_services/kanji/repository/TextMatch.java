package baddee.japanese_dictionary_services.kanji.repository;

/** One row of {@link KanjiRepository#searchText}: a kanji and its match tier (0 full, 1 prefix). */
public interface TextMatch {

	String getCharacter();

	int getTier();
}
