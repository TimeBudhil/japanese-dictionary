package baddee.japanese_dictionary_services.search.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;

import baddee.japanese_dictionary_services.normalization.KanaConversion;
import baddee.japanese_dictionary_services.normalization.NormalizationApi;
import baddee.japanese_dictionary_services.parsing.InputType;
import baddee.japanese_dictionary_services.parsing.ParsingApi;
import baddee.japanese_dictionary_services.search.models.InputKind;
import baddee.japanese_dictionary_services.search.models.Lang;
import baddee.japanese_dictionary_services.search.models.SearchInput;

/**
 * The input-reading step of search (R7.2, R7.7): honours {@code lang}, detects the input type, and
 * turns romaji into kana through the public APIs of {@code parsing} and {@code normalization}.
 * Quoted input is always English (D116).
 */
@Component
class InputReader {

	private final ParsingApi parsing;
	private final NormalizationApi normalization;

	InputReader(ParsingApi parsing, NormalizationApi normalization) {
		this.parsing = parsing;
		this.normalization = normalization;
	}

	SearchInput read(String typed, Lang lang) {
		String text = typed.strip();
		if (isQuoted(text)) {
			String inner = text.substring(1, text.length() - 1).strip();
			if (inner.isEmpty()) {
				throw new ErrorResponseException(HttpStatus.BAD_REQUEST,
						ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "q must not be blank."), null);
			}
			return english(typed, inner);
		}
		InputType detected = parsing.detectInputType(text);
		return switch (lang) {
			case EN -> detected == InputType.JAPANESE ? japanese(typed, text) : english(typed, text);
			case JA -> detected == InputType.JAPANESE ? japanese(typed, text)
					: convert(typed, text, false);
			case AUTO -> switch (detected) {
				case JAPANESE -> japanese(typed, text);
				case ROMAJI -> convert(typed, text, true);
				case ENGLISH -> english(typed, text);
			};
		};
	}

	/** Romaji becomes kana; text that is not valid romaji stays as typed, English. */
	private SearchInput convert(String typed, String text, boolean offerEnglish) {
		return normalization.romajiToKana(text)
				.map((KanaConversion k) -> new SearchInput(typed, InputType.ROMAJI, k.kana(), InputKind.JAPANESE,
						k.alternatives(), offerEnglish))
				.orElseGet(() -> english(typed, text));
	}

	private static SearchInput english(String typed, String query) {
		return new SearchInput(typed, InputType.ENGLISH, query, InputKind.ENGLISH, List.of(), false);
	}

	private static SearchInput japanese(String typed, String query) {
		return new SearchInput(typed, InputType.JAPANESE, query, InputKind.JAPANESE, List.of(), false);
	}

	private static boolean isQuoted(String text) {
		return text.length() >= 2 && text.startsWith("\"") && text.endsWith("\"");
	}
}
