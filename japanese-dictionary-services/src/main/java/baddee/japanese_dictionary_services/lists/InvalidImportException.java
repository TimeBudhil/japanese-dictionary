package baddee.japanese_dictionary_services.lists;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 400 for an import file the module cannot read: wrong format, malformed content or too many rows (R19.1, R19.3). */
public class InvalidImportException extends ErrorResponseException {

	public InvalidImportException(String detail) {
		super(HttpStatus.BAD_REQUEST, ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail), null);
	}
}
