package baddee.japanese_dictionary_services.lists;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 400 for an export request the module cannot honour: an unknown field, a type with no fields, a bad id (R18.2). */
public class InvalidExportException extends ErrorResponseException {

	public InvalidExportException(String detail) {
		super(HttpStatus.BAD_REQUEST, ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail), null);
	}
}
