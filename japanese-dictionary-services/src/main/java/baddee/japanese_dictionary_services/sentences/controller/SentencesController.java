package baddee.japanese_dictionary_services.sentences.controller;

import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import baddee.japanese_dictionary_services.sentences.SentenceDetail;
import baddee.japanese_dictionary_services.sentences.SentenceWithSegments;
import baddee.japanese_dictionary_services.sentences.SentencesApi;

/**
 * Read-only sentence endpoints. Depends only on {@link SentencesApi}. Bad parameters become 400
 * ProblemDetails through Spring's method validation (D28, D29).
 */
@RestController
@RequestMapping("/api/v1/sentences")
public class SentencesController {

	/** Longest accepted headword. */
	static final int MAX_WORD_LENGTH = 100;

	/** Most ids one batch read takes (D177). */
	static final int MAX_BATCH_IDS = 100;

	private final SentencesApi sentences;

	public SentencesController(SentencesApi sentences) {
		this.sentences = sentences;
	}

	/** One sentence by id, retired ones included (D98). 404 if unknown. */
	@GetMapping("/{id}")
	public SentenceWithSegments getSentence(@PathVariable long id) {
		return sentences.findWithSegmentsById(id).orElseThrow(() -> new SentenceNotFoundException(id));
	}

	/** Sentences by id, retired ones included, in the order asked; unknown ids are left out (D177, D98). */
	@GetMapping(params = "ids")
	public List<SentenceDetail> getSentences(@RequestParam @Size(max = MAX_BATCH_IDS) List<Long> ids) {
		return sentences.findAllById(ids);
	}

	/** Sentences listing the headword {@code word}, good examples first, then shorter, then by id (D97). */
	@GetMapping(params = "word")
	public Page<SentenceDetail> byWord(
			@RequestParam @NotBlank @Size(max = MAX_WORD_LENGTH) String word,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
		return sentences.findByHeadword(word, PageRequest.of(page, size));
	}

	/** Active sentences whose Japanese or English text matches {@code q}, paged (R4.3, D98). */
	@GetMapping(params = "q")
	public Page<SentenceDetail> searchText(
			@RequestParam @NotBlank @Size(max = MAX_WORD_LENGTH) String q,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
		return sentences.searchText(q, PageRequest.of(page, size));
	}
}
