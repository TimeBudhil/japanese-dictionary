package baddee.japanese_dictionary_services.parsing.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyList;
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
		when(vocabulary.findExactEntSeqs(anyCollection())).thenReturn(Map.of("私", 1311110L, "学生", 1206900L));
		when(vocabulary.findAllByEntSeq(anyList())).thenReturn(List.of(
				new VocabEntryDetail(1311110L, true, List.of("私"), List.of("わたし"), List.of()),
				new VocabEntryDetail(1206900L, true, List.of("学生"), List.of("がくせい"), List.of())));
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

	@Test
	void eachDistinctDictionaryFormIsLookedUpOnceInOneBatchCall() {
		when(vocabulary.findExactEntSeqs(anyCollection())).thenReturn(Map.of());

		api.parse("猫と猫と猫");

		@SuppressWarnings("unchecked")
		ArgumentCaptor<java.util.Collection<String>> forms = ArgumentCaptor.forClass(java.util.Collection.class);
		verify(vocabulary, times(1)).findExactEntSeqs(forms.capture());
		assertThat(forms.getValue()).containsExactlyInAnyOrder("猫", "と");
	}

	@Test
	void aTextWithNoWordsMakesNoVocabularyCall() {
		assertThat(api.parse("。。。")).isEmpty();
		verify(vocabulary, never()).findExactEntSeqs(anyCollection());
	}
}
