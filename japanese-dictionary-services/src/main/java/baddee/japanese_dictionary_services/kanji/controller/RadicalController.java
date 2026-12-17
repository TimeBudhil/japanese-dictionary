package baddee.japanese_dictionary_services.kanji.controller;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.kanji.RadicalGroup;

/** The radicals list for a radical picker. Part of the kanji module (D87). */
@RestController
@RequestMapping("/api/v1/radicals")
public class RadicalController {

	private final KanjiApi kanji;

	public RadicalController(KanjiApi kanji) {
		this.kanji = kanji;
	}

	/**
	 * All radicals grouped by stroke count, with kanji counts and, given {@code selected}
	 * (repeated or comma separated), whether each still combines with them (D191). Not paged:
	 * there are ~250.
	 */
	@GetMapping
	public List<RadicalGroup> listRadicals(
			@RequestParam(required = false) @Size(max = KanjiController.MAX_RADICALS) List<@NotBlank String> selected) {
		List<String> stripped = selected == null ? List.of() : selected.stream().map(String::strip).toList();
		return kanji.findRadicalGroups(stripped);
	}
}
