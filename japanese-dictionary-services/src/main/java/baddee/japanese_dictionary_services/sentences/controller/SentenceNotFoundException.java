package baddee.japanese_dictionary_services.sentences.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 404 for an unknown sentence id, rendered as an RFC 9457 ProblemDetail (D29). */
public class SentenceNotFoundException extends ErrorResponseException {

	public SentenceNotFoundException(long id) {
		super(HttpStatus.NOT_FOUND,
				ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "No sentence with id " + id + "."), null);
	}
}
