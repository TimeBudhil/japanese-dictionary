package baddee.japanese_dictionary_services.vocabulary.controller;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/**
 * Read-only vocabulary endpoints. Depends only on {@link VocabularyApi}, the same API other
 * modules use (D37).
 *
 * <p>Bad parameters ({@code @Min}/{@code @Max}/{@code @NotBlank}/{@code @Size}, or a
 * non-numeric id) become 400 ProblemDetails through Spring's built-in method validation and
 * Boot's ProblemDetail handler (D28, D29).
 */
@RestController
@RequestMapping("/api/v1/vocabulary")
public class VocabularyController {

	/** Longest accepted query. Dictionary lookups are short; this bounds the ES term/prefix work. */
	static final int MAX_QUERY_LENGTH = 100;

	/** Most ids one batch read takes (D177). */
	static final int MAX_BATCH_IDS = 100;

	private final VocabularyApi vocabulary;

	public VocabularyController(VocabularyApi vocabulary) {
		this.vocabulary = vocabulary;
	}

	/** One entry by JMdict id. 404 if unknown. */
	@GetMapping("/{entSeq}")
	public VocabEntryDetail getEntry(@PathVariable long entSeq) {
		return vocabulary.findByEntSeq(entSeq)
				.orElseThrow(() -> new VocabEntryNotFoundException(entSeq));
	}

	/**
	 * Entries by id, retired ones included, in the order asked (D177, D76). Unknown ids are left
	 * out. More than {@link #MAX_BATCH_IDS} ids is a 400 (D28).
	 */
	@GetMapping(params = "ids")
	public List<VocabEntryDetail> getEntries(@RequestParam @Size(max = MAX_BATCH_IDS) List<Long> ids) {
		return vocabulary.findAllByEntSeq(ids);
	}

	/**
	 * Entries matching {@code q} (exact, then prefix on kanji/kana, then English glosses),
	 * as a page (D28). A page past the first 10,000 hits is a 400.
	 *
	 * <p>With {@code containsKanji} instead of {@code q}: the active words whose writing
	 * contains that one kanji, common first (R1.5). Give {@code q}, {@code tags} or
	 * {@code containsKanji}; the last stands alone.
	 *
	 * <p>{@code tags}: comma-separated JMdict part-of-speech or misc codes (such as {@code sl}),
	 * all of which a word must carry (AND), with or without {@code q} (R7.5). Unknown code: 400.
	 */
	@GetMapping
	public Page<VocabEntryDetail> search(
			@RequestParam(required = false) @Size(max = MAX_QUERY_LENGTH) String q,
			@RequestParam(required = false) @Pattern(regexp = "^\\S$") String containsKanji,
			@RequestParam(required = false) List<String> tags,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
		boolean hasQ = q != null;
		boolean hasKanji = containsKanji != null;
		List<String> tagCodes = tagCodes(tags);
		if (hasKanji && (hasQ || !tagCodes.isEmpty())) {
			throw badRequest("containsKanji cannot be combined with q or tags.");
		}
		if (!hasKanji && !hasQ && tagCodes.isEmpty()) {
			throw badRequest("Give q, tags or containsKanji.");
		}
		if (hasKanji) {
			return vocabulary.searchEntriesContainingKanji(containsKanji, PageRequest.of(page, size));
		}
		if (hasQ && q.isBlank()) {
			throw badRequest("q must not be blank.");
		}
		return vocabulary.searchEntries(q, tagCodes, PageRequest.of(page, size));
	}

	/** Stripped tag codes without blanks; the API takes them as given. */
	private static List<String> tagCodes(List<String> tags) {
		return tags == null ? List.of() : tags.stream().map(String::strip).filter(t -> !t.isEmpty()).toList();
	}

	private static ErrorResponseException badRequest(String detail) {
		return new ErrorResponseException(HttpStatus.BAD_REQUEST,
				ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail), null);
	}
}
