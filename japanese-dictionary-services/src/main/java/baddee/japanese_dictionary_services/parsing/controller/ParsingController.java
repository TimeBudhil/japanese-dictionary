package baddee.japanese_dictionary_services.parsing.controller;

import jakarta.validation.Valid;

import java.util.List;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import baddee.japanese_dictionary_services.parsing.ParsedWord;
import baddee.japanese_dictionary_services.parsing.ParsingApi;

/**
 * {@code POST /api/v1/parse}: the words of a text, in order, each linked to a vocab entry when one
 * matches (R35.1, D165, D172). The text is in the body, so no URL length limit applies. A blank or
 * malformed body is a 400 ProblemDetail through Boot's handler (D29).
 */
@RestController
@RequestMapping("/api/v1/parse")
public class ParsingController {

	private final ParsingApi parsing;

	public ParsingController(ParsingApi parsing) {
		this.parsing = parsing;
	}

	@PostMapping
	public List<ParsedWord> parse(@Valid @RequestBody ParseRequest request) {
		return parsing.parse(request.text());
	}
}
