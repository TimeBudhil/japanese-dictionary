package baddee.japanese_dictionary_services.lists.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** No list has this slug: a 404 ProblemDetail. */
public class ListNotFoundException extends ErrorResponseException {

	public ListNotFoundException(String slug) {
		super(HttpStatus.NOT_FOUND,
				ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "No list with slug " + slug + "."), null);
	}
}
