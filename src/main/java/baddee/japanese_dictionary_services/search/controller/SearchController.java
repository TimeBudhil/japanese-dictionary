package baddee.japanese_dictionary_services.search.controller;

import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import baddee.japanese_dictionary_services.search.dto.SearchHit;
import baddee.japanese_dictionary_services.search.dto.SearchResponse;
import baddee.japanese_dictionary_services.search.models.Lang;
import baddee.japanese_dictionary_services.search.services.SearchResult;
import baddee.japanese_dictionary_services.search.models.CandidateType;
import baddee.japanese_dictionary_services.search.services.SearchService;

/**
 * {@code GET /api/v1/search} (R7.1). Bad parameters become 400 ProblemDetails, as in the other
 * modules (D28, D29).
 */
@RestController
@RequestMapping("/api/v1/search")
public class SearchController {

	/** Longest accepted query (D79). */
	static final int MAX_QUERY_LENGTH = 100;

	/** No {@code types} means vocabulary and kanji (D112). */
	private static final Set<CandidateType> DEFAULT_TYPES = EnumSet.of(CandidateType.VOCABULARY, CandidateType.KANJI);

	private final SearchService search;

	public SearchController(SearchService search) {
		this.search = search;
	}

	@GetMapping
	public SearchResponse search(
			@RequestParam(required = false) @Size(max = MAX_QUERY_LENGTH) String q,
			@RequestParam(required = false) List<String> tags,
			@RequestParam(required = false) List<String> types,
			@RequestParam(defaultValue = "auto") String lang,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
		List<String> tagCodes = tags == null ? List.of() : tags.stream().map(String::strip).filter(t -> !t.isEmpty()).toList();
		boolean hasQuery = q != null && !q.isBlank();
		if (!hasQuery && tagCodes.isEmpty()) {
			throw badRequest("Give q, or tags to list the words with those tags.");
		}
		Lang parsedLang = Lang.parse(lang)
				.orElseThrow(() -> badRequest("Unknown lang '" + lang + "'. Use auto, ja or en."));
		Set<CandidateType> parsedTypes = parseTypes(types);
		if (!tagCodes.isEmpty()) {
			// D126: tags only apply to vocabulary
			if (types != null && !types.isEmpty() && !parsedTypes.equals(EnumSet.of(CandidateType.VOCABULARY))) {
				throw badRequest("tags can only be combined with types=vocabulary.");
			}
			parsedTypes = EnumSet.of(CandidateType.VOCABULARY);
		}
		SearchResult result = search.search(hasQuery ? q : null, parsedLang, parsedTypes, tagCodes,
				PageRequest.of(page, size));
		Page<SearchHit> found = result.page();
		return new SearchResponse(found.getContent(), new PagedModel.PageMetadata(found.getSize(), found.getNumber(),
				found.getTotalElements(), found.getTotalPages()), result.report());
	}

	private static Set<CandidateType> parseTypes(List<String> types) {
		if (types == null || types.isEmpty()) {
			return DEFAULT_TYPES;
		}
		Set<CandidateType> parsed = EnumSet.noneOf(CandidateType.class);
		for (String type : types) {
			try {
				parsed.add(CandidateType.valueOf(type.strip().toUpperCase(Locale.ROOT)));
			}
			catch (IllegalArgumentException e) {
				throw badRequest("Unknown type '" + type + "'. Use vocabulary, kanji or names.");
			}
		}
		return parsed;
	}

	private static ErrorResponseException badRequest(String detail) {
		return new ErrorResponseException(HttpStatus.BAD_REQUEST,
				ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail), null);
	}
}
