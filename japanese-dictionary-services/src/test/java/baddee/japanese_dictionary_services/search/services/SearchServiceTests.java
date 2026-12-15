package baddee.japanese_dictionary_services.search.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.EnumSet;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.names.NamesApi;
import baddee.japanese_dictionary_services.parsing.Deinflection;
import baddee.japanese_dictionary_services.parsing.InputType;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.WordClass;
import baddee.japanese_dictionary_services.search.models.CandidateType;
import baddee.japanese_dictionary_services.search.models.InputKind;
import baddee.japanese_dictionary_services.search.models.Lang;
import baddee.japanese_dictionary_services.search.models.SearchInput;
import baddee.japanese_dictionary_services.sentences.SentenceDetail;
import baddee.japanese_dictionary_services.sentences.SentencesApi;
import baddee.japanese_dictionary_services.vocabulary.MatchTier;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabSense;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** The page total counts each entry once (R7.1, D125), at the {@link SearchService#search} seam. */
class SearchServiceTests {

	private final InputReader inputReader = mock(InputReader.class);
	private final ParsingApi parsing = mock(ParsingApi.class);
	private final VocabularyApi vocabulary = mock(VocabularyApi.class);
	private final SentencesApi sentences = mock(SentencesApi.class);
	private final SearchService service = new SearchService(inputReader, parsing, vocabulary, mock(KanjiApi.class),
			mock(NamesApi.class), sentences);

	@Test
	void anEntryReachedByTwoDeinflectionCandidatesIsCountedOnce() {
		when(inputReader.read("食べた", Lang.AUTO)).thenReturn(new SearchInput("食べた", InputType.JAPANESE, "食べた",
				InputKind.JAPANESE, List.of(), false));
		when(parsing.deinflect("食べた")).thenReturn(List.of(
				new Deinflection("食べた", List.of(), WordClass.UNSPECIFIED),
				new Deinflection("食べる", List.of("past"), WordClass.ICHIDAN),
				new Deinflection("食べる", List.of("past"), WordClass.GODAN_R)));
		when(vocabulary.findCandidates(eq("食べた"), any(List.class), any())).thenReturn(new PageImpl<>(List.of()));
		when(vocabulary.findCandidates(eq("食べる"), any(List.class), any()))
				.thenReturn(new PageImpl<>(List.of(new VocabCandidate(1358280, MatchTier.EXACT, true))));
		VocabEntryDetail taberu = new VocabEntryDetail(1358280, true, List.of("食べる"), List.of("たべる"),
				List.of(new VocabSense(List.of("to eat"), List.of("v1", "v5r"), List.of())));
		when(vocabulary.findAllByEntSeq(any())).thenReturn(List.of(taberu));

		var result = service.search("食べた", Lang.AUTO, EnumSet.of(CandidateType.VOCABULARY), List.of(),
				PageRequest.of(0, 1));

		assertThat(result.page().getContent()).hasSize(1);
		assertThat(result.page().getTotalElements()).isEqualTo(1);
	}

	@Test
	void sentencesAreRankedByMatchTierNotByTheirOrderFromTheSentencesApi() {
		when(inputReader.read("eat", Lang.AUTO)).thenReturn(new SearchInput("eat", InputType.ENGLISH, "eat",
				InputKind.ENGLISH, List.of(), false));
		SentenceDetail partial = new SentenceDetail(1, "もっと食べる。", "You should eat more fruit.");
		SentenceDetail prefix = new SentenceDetail(2, "食べる。", "Eat more.");
		SentenceDetail exact = new SentenceDetail(3, "食べる。", "eat");
		when(sentences.searchText(eq("eat"), any()))
				.thenReturn(new PageImpl<>(List.of(partial, prefix, exact)));

		var result = service.search("eat", Lang.AUTO, EnumSet.of(CandidateType.SENTENCES), List.of(),
				PageRequest.of(0, 10));

		assertThat(result.page().getContent()).extracting(h -> ((SentenceDetail) h.result()).id())
				.containsExactly(3L, 2L, 1L);
	}
}
