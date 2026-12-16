package baddee.japanese_dictionary_services.kanji;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.ErrorResponseException;

/** 400 for a selected radical that does not exist, rendered as an RFC 9457 ProblemDetail (D29). */
public class UnknownRadicalException extends ErrorResponseException {

	public UnknownRadicalException(String radical) {
		super(HttpStatus.BAD_REQUEST,
				ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "No radical " + radical + "."),
				null);
	}
}
