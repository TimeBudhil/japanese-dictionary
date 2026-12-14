package baddee.japanese_dictionary_services.search;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 400 for a search request whose parameters are missing, unknown or cannot be combined (R7.1, R7.5, D126). */
public class InvalidSearchRequestException extends ErrorResponseException {

	public InvalidSearchRequestException(String detail) {
		super(HttpStatus.BAD_REQUEST, ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail), null);
	}
}
