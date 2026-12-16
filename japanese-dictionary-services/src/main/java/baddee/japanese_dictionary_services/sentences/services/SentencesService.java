package baddee.japanese_dictionary_services.sentences.services;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.parsing.Word;
import baddee.japanese_dictionary_services.sentences.SentenceDetail;
import baddee.japanese_dictionary_services.sentences.SentenceSegment;
import baddee.japanese_dictionary_services.sentences.SentenceWithSegments;
import baddee.japanese_dictionary_services.sentences.SentencesApi;
import baddee.japanese_dictionary_services.sentences.integration.SentenceSearchClient;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;
import baddee.japanese_dictionary_services.vocabulary.MatchTier;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/**
 * Implements {@link SentencesApi}: Elasticsearch picks and orders the ids, Postgres supplies the text.
 * The search call runs outside any transaction, so it holds no database connection.
 */
@Service
public class SentencesService implements SentencesApi {

	private final SentenceSearchClient searchClient;
	private final SentenceReader reader;

	private final ParsingApi parsing;
	private final VocabularyApi vocabulary;

	public SentencesService(SentenceSearchClient searchClient, SentenceReader reader, ParsingApi parsing,
			VocabularyApi vocabulary) {
		this.searchClient = searchClient;
		this.reader = reader;
		this.parsing = parsing;
		this.vocabulary = vocabulary;
	}

	@Override
	public Optional<SentenceDetail> findById(long id) {
		return reader.findById(id);
	}

	@Override
	public List<SentenceDetail> findAllById(List<Long> ids) {
		return reader.findAllById(ids);
	}

	@Override
	public Optional<SentenceWithSegments> findWithSegmentsById(long id) {
		return reader.findById(id).map(s -> new SentenceWithSegments(s.id(), s.japanese(), s.english(),
				parsing.splitSentence(s.japanese()).stream().map(this::link).toList()));
	}

	/** Links a word to the best exact vocab match of its dictionary form, if any (D118), with its furigana. */
	private SentenceSegment link(Word word) {
		Optional<Long> entSeq = vocabulary.findCandidates(word.dictionaryForm(), PageRequest.of(0, 1)).stream()
				.filter(c -> c.tier() == MatchTier.EXACT)
				.map(VocabCandidate::entSeq)
				.findFirst();
		return new SentenceSegment(word.surface(), word.dictionaryForm(), word.reading(), entSeq.orElse(null),
				entSeq.map(id -> furiganaOf(id, word.dictionaryForm())).orElse(List.of()));
	}

	/** Furigana of the first stored reading of the entry's kanji writing equal to the form; empty otherwise (D156). */
	private List<FuriganaSegment> furiganaOf(long entSeq, String dictionaryForm) {
		return vocabulary.findByEntSeq(entSeq)
				.filter(entry -> entry.kanji().contains(dictionaryForm))
				.flatMap(entry -> entry.readings().stream()
						.map(reading -> vocabulary.findFurigana(dictionaryForm, reading))
						.flatMap(Optional::stream)
						.findFirst())
				.orElse(List.of());
	}

	@Override
	public Page<SentenceDetail> findByHeadword(String headword, Pageable pageable) {
		return withText(searchClient.findIdsByHeadword(headword, pageable));
	}

	@Override
	public Page<SentenceDetail> searchText(String text, Pageable pageable) {
		return withText(searchClient.findIdsByText(text, pageable));
	}

	/** The page of ids from search, with each sentence's text read from Postgres, keeping the page and total. */
	private Page<SentenceDetail> withText(Page<Long> ids) {
		return new PageImpl<>(reader.findAllById(ids.getContent()), ids.getPageable(), ids.getTotalElements());
	}
}
