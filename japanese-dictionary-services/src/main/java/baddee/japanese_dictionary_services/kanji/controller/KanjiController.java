package baddee.japanese_dictionary_services.kanji.controller;

import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.kanji.KanjiDetail;
import baddee.japanese_dictionary_services.kanji.KanjiFilters;
import baddee.japanese_dictionary_services.kanji.KanjiSummary;

/**
 * Read-only kanji endpoints. Depends only on {@link KanjiApi} (D37). Bad parameters become 400
 * ProblemDetails through method validation (D28, D29).
 */
@RestController
@RequestMapping("/api/v1/kanji")
public class KanjiController {

	/** No kanji has more than 12 radicals; this only bounds the input. */
	static final int MAX_RADICALS = 20;

	/** The same query limit as search (D79). */
	static final int MAX_QUERY_LENGTH = 100;

	/** Most characters one batch read takes (D177). */
	static final int MAX_BATCH_CHARS = 100;

	private final KanjiApi kanji;

	public KanjiController(KanjiApi kanji) {
		this.kanji = kanji;
	}

	/** One kanji by its character, bare rows and retired kanji included (D85). 404 if unknown. */
	@GetMapping("/{character}")
	public KanjiDetail getKanji(@PathVariable String character) {
		return kanji.findByCharacter(character)
				.orElseThrow(() -> new KanjiNotFoundException(character));
	}

	/**
	 * Kanji rows by character, retired and bare ones included, in the order asked; unknown
	 * characters are left out (D177, D76). {@code chars} is the characters written together or
	 * separated by commas; more than {@link #MAX_BATCH_CHARS} is a 400 (D28).
	 */
	@GetMapping(params = "chars")
	public List<KanjiDetail> getKanjiBatch(@RequestParam String chars) {
		List<String> characters = chars.codePoints()
				.filter(cp -> cp != ',' && !Character.isWhitespace(cp))
				.mapToObj(Character::toString)
				.toList();
		if (characters.size() > MAX_BATCH_CHARS) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"chars takes at most " + MAX_BATCH_CHARS + " characters.");
		}
		return kanji.findAllByCharacter(characters);
	}

	/**
	 * Either text search ({@code q=}: meaning, reading or characters, D113) or kanji containing
	 * every given radical ({@code radicals=日,木} or repeated, with optional exact filters, D84,
	 * D89), as a page. Exactly one of {@code q} and {@code radicals} is required.
	 */
	@GetMapping
	public Page<KanjiSummary> search(
			@RequestParam(required = false) @Size(max = MAX_QUERY_LENGTH) String q,
			@RequestParam(required = false) @Size(max = MAX_RADICALS) List<@NotBlank String> radicals,
			@RequestParam(required = false) @Min(1) Integer strokes,
			@RequestParam(required = false) @Min(1) @Max(10) Integer grade,
			@RequestParam(required = false) Boolean joyo,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
		boolean hasQuery = q != null;
		boolean hasRadicals = radicals != null && !radicals.isEmpty();
		if (hasQuery == hasRadicals) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Give either q or radicals, not both or neither.");
		}
		if (hasQuery) {
			if (q.isBlank()) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "q must not be blank.");
			}
			return kanji.searchText(q.strip(), PageRequest.of(page, size));
		}
		List<String> stripped = radicals.stream().map(String::strip).toList();
		return kanji.findByRadicals(stripped, new KanjiFilters(strokes, grade, joyo), PageRequest.of(page, size));
	}
}
