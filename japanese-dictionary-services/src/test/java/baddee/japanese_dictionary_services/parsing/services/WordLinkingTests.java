package baddee.japanese_dictionary_services.parsing.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import baddee.japanese_dictionary_services.normalization.services.NormalizationService;
import baddee.japanese_dictionary_services.parsing.ParsedWord;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** R35.1 / D172: parsing links each word to its vocab entry and furigana, one batch lookup per text. */
class WordLinkingTests {

	private final VocabularyApi vocabulary = mock(VocabularyApi.class);
	private final ParsingApi api = new ParsingService(new NormalizationService(), vocabulary);

	@Test
	void parseReturnsWordsInOrderWithEntryIdAndFurigana() {
		when(vocabulary.findExactEntries(anyCollection())).thenReturn(Map.of(
				"私", List.of(new VocabEntryDetail(1311110L, true, List.of("私"), List.of("わたし"), List.of())),
				"学生", List.of(new VocabEntryDetail(1206900L, true, List.of("学生"), List.of("がくせい"), List.of()))));
		when(vocabulary.findFurigana("学生", "がくせい"))
				.thenReturn(Optional.of(List.of(new FuriganaSegment("学生", "がくせい"))));
		when(vocabulary.findFurigana("私", "わたし"))
				.thenReturn(Optional.of(List.of(new FuriganaSegment("私", "わたし"))));

		List<ParsedWord> words = api.parse("私は学生です");

		assertThat(words).extracting(ParsedWord::surface).containsExactly("私", "は", "学生", "です");
		assertThat(words).extracting(ParsedWord::dictionaryForm).containsExactly("私", "は", "学生", "です");
		assertThat(words.get(2).reading()).isEqualTo("ガクセイ");
		assertThat(words.get(2).entSeq()).isEqualTo(1206900L);
		assertThat(words.get(2).furigana()).containsExactly(new FuriganaSegment("学生", "がくせい"));
		assertThat(words.get(1).entSeq()).isNull();
		assertThat(words.get(1).furigana()).isEmpty();
	}

	/** Two entries share the writing 学生; the one whose reading is the parsed reading wins, not the lower id. */
	@Test
	void whenEntriesShareAWritingTheOneWithTheParsedReadingIsLinked() {
		VocabEntryDetail gakusho = new VocabEntryDetail(2586260L, false, List.of("学生"), List.of("がくしょう"), List.of());
		VocabEntryDetail gakusei = new VocabEntryDetail(1206900L, true, List.of("学生"), List.of("がくせい"), List.of());
		when(vocabulary.findExactEntries(anyCollection()))
				.thenReturn(Map.of("学生", List.of(gakusho, gakusei)));
		when(vocabulary.findFurigana("学生", "がくせい"))
				.thenReturn(Optional.of(List.of(new FuriganaSegment("学生", "がくせい"))));
		when(vocabulary.findFurigana("学生", "がくしょう"))
				.thenReturn(Optional.of(List.of(new FuriganaSegment("学生", "がくしょう"))));

		ParsedWord word = api.parse("私は学生です").get(2);

		assertThat(word.entSeq()).isEqualTo(1206900L);
		assertThat(word.furigana()).containsExactly(new FuriganaSegment("学生", "がくせい"));
	}

	@Test
	void whenNoReadingMatchesACommonEntryThenTheLowestIdWins() {
		VocabEntryDetail rare = new VocabEntryDetail(10L, false, List.of("学生"), List.of("あ"), List.of());
		VocabEntryDetail commonHigh = new VocabEntryDetail(30L, true, List.of("学生"), List.of("い"), List.of());
		VocabEntryDetail commonLow = new VocabEntryDetail(20L, true, List.of("学生"), List.of("う"), List.of());
		when(vocabulary.findExactEntries(anyCollection()))
				.thenReturn(Map.of("学生", List.of(rare, commonHigh, commonLow)));

		assertThat(api.parse("学生").get(0).entSeq()).isEqualTo(20L);
	}

	@Test
	void whenSeveralEntriesMatchTheReadingACommonOneThenTheLowestIdWins() {
		VocabEntryDetail rare = new VocabEntryDetail(10L, false, List.of("学生"), List.of("がくせい"), List.of());
		VocabEntryDetail commonHigh = new VocabEntryDetail(30L, true, List.of("学生"), List.of("がくせい"), List.of());
		VocabEntryDetail commonLow = new VocabEntryDetail(20L, true, List.of("学生"), List.of("がくせい"), List.of());
		when(vocabulary.findExactEntries(anyCollection()))
				.thenReturn(Map.of("学生", List.of(rare, commonHigh, commonLow)));

		assertThat(api.parse("学生").get(0).entSeq()).isEqualTo(20L);
	}

	@Test
	void eachDistinctDictionaryFormIsLookedUpOnceInOneBatchCall() {
		when(vocabulary.findExactEntries(anyCollection())).thenReturn(Map.of());

		api.parse("猫と猫と猫");

		@SuppressWarnings("unchecked")
		ArgumentCaptor<java.util.Collection<String>> forms = ArgumentCaptor.forClass(java.util.Collection.class);
		verify(vocabulary, times(1)).findExactEntries(forms.capture());
		assertThat(forms.getValue()).containsExactlyInAnyOrder("猫", "と");
	}

	@Test
	void aTextWithNoWordsMakesNoVocabularyCall() {
		assertThat(api.parse("。。。")).isEmpty();
		verify(vocabulary, never()).findExactEntries(anyCollection());
	}
}
