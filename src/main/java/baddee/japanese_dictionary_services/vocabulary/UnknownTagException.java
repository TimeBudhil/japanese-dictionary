package baddee.japanese_dictionary_services.vocabulary;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 400 for a {@code tags} code that is no JMdict part-of-speech or misc code in the data (R7.5). */
public class UnknownTagException extends ErrorResponseException {

	public UnknownTagException(List<String> unknown) {
		super(HttpStatus.BAD_REQUEST,
				ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
						"Unknown tag code(s): " + String.join(", ", unknown) + "."),
				null);
	}
}
