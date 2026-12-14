package baddee.japanese_dictionary_services.search;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 400 for a page that ends past the first {@code maxHits} results (R7.1, D125). */
public class SearchPageTooDeepException extends ErrorResponseException {

	public SearchPageTooDeepException(int maxHits) {
		super(HttpStatus.BAD_REQUEST,
				ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
						"Only the first " + maxHits + " results can be paged through. Refine the query."),
				null);
	}
}
