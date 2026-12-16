package baddee.japanese_dictionary_services.lists;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.lists.services.ListsService;
import baddee.japanese_dictionary_services.vocabulary.MatchTier;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** The pick reaches any index of the common words, past the 10,000-hit search limit (D155). */
class WordOfTheDayPickTests {

	@Test
	void pickCanLandBeyond10000() {
		VocabularyApi vocabulary = mock(VocabularyApi.class);
		when(vocabulary.countCommon()).thenReturn(25_000L);
		// SHA-256("2026-12-19") first 8 bytes, unsigned, mod 25000 = 14394 (worked out outside the code).
		when(vocabulary.findCommonAt(14_394L)).thenReturn(Optional.of(new VocabCandidate(777, MatchTier.EXACT, true)));
		Clock clock = Clock.fixed(Instant.parse("2026-12-19T08:00:00Z"), ZoneOffset.UTC);

		Optional<VocabCandidate> word = new ListsService(vocabulary, mock(KanjiApi.class), clock, mock(baddee.japanese_dictionary_services.lists.services.ListExporter.class), mock(baddee.japanese_dictionary_services.lists.services.ListImporter.class)).wordOfTheDay();

		assertThat(word).map(VocabCandidate::entSeq).contains(777L);
	}
}
