package baddee.japanese_dictionary_services.lists.controller;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import baddee.japanese_dictionary_services.lists.ListSummary;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;

/** Read-only list endpoints (R8.1, D11). Only {@code GET} is mapped, so a write is a 405. */
@RestController
@RequestMapping("/api/v1/lists")
public class ListsController {

	private final ListsApi lists;

	public ListsController(ListsApi lists) {
		this.lists = lists;
	}

	/** The catalogue of every list. */
	@GetMapping
	public List<ListSummary> catalogue() {
		return lists.catalogue();
	}

	/** The word of the day (R10.1). A literal path, so it wins over {@code /{slug}}. 404 if no word is common. */
	@GetMapping("/word-of-the-day")
	public VocabCandidate wordOfTheDay() {
		return lists.wordOfTheDay().orElseThrow(() -> new ListNotFoundException("word-of-the-day"));
	}

	/** One list as a page (D28). 404 if the slug is unknown. */
	@GetMapping("/{slug}")
	public Page<?> list(@PathVariable String slug,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
		return lists.findPage(slug, PageRequest.of(page, size))
				.orElseThrow(() -> new ListNotFoundException(slug));
	}
}
