package baddee.japanese_dictionary_services.sentences;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 400 for a page ending past the first {@code limit} hits (the Elasticsearch result window). */
public class SentencePageTooDeepException extends ErrorResponseException {

	public SentencePageTooDeepException(int limit) {
		super(HttpStatus.BAD_REQUEST, ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
				"Only the first " + limit + " sentences can be paged through."), null);
	}
}
