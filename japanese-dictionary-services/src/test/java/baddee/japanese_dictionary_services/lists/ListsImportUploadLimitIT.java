package baddee.japanese_dictionary_services.lists;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.BufferedOutputStream;
import java.io.OutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/**
 * Checks the 50 MB import upload limit (R19.3, D168). It needs {@code RANDOM_PORT} because MockMvc
 * never goes through the servlet container, so it does not enforce the multipart limits; only a
 * real HTTP request does. The Postgres and Elasticsearch containers are still the shared static
 * ones of {@link IntegrationTest}; only the Spring context differs (one extra, for the real server).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ListsImportUploadLimitIT extends IntegrationTest {

	private static final String BASE = "/api/v1/lists";

	@LocalServerPort
	private int port;

	private static final long MB = 1024L * 1024L;

	/** Posts a CSV of the given size as a multipart upload on the real server, so the container's limits apply. */
	private HttpResponse<String> uploadCsv(long bytes) throws Exception {
		String boundary = "----limit";
		byte[] head = ("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"big.csv\"\r\n"
				+ "Content-Type: text/csv\r\n\r\n").getBytes(StandardCharsets.UTF_8);
		byte[] tail = ("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8);
		byte[] first = "食べる,to eat\n".getBytes(StandardCharsets.UTF_8);
		Path file = Files.createTempFile("lists-import-", ".multipart");
		try {
			try (OutputStream out = new BufferedOutputStream(Files.newOutputStream(file))) {
				out.write(head);
				out.write(first);
				// The rest is filler in one long cell, so the file is big but has a single row.
				byte[] filler = new byte[1024 * 1024];
				Arrays.fill(filler, (byte) 'a');
				long left = bytes - first.length;
				while (left > 0) {
					int n = (int) Math.min(left, filler.length);
					out.write(filler, 0, n);
					left -= n;
				}
				out.write(tail);
			}
			HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + BASE + "/import"))
					.header("Content-Type", "multipart/form-data; boundary=" + boundary)
					.POST(HttpRequest.BodyPublishers.ofFile(file)).build();
			return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
		} finally {
			Files.deleteIfExists(file);
		}
	}

	@Test
	void importReturnsTheRowsOfACsv() throws Exception {
		HttpResponse<String> response = uploadCsv(200);
		assertThat(response.statusCode()).isEqualTo(200);
		assertThat(response.body()).contains("食べる").contains("to eat");
	}

	@Test
	void importAcceptsAFileJustUnder50MB() throws Exception {
		HttpResponse<String> response = uploadCsv(50 * MB - 10 * 1024);
		// Not refused for size: the multipart limit (50 MB, D168) lets it through to the parser.
		assertThat(response.statusCode()).isNotEqualTo(413);
		assertThat(response.body()).doesNotContainIgnoringCase("maximum upload size");
	}

	@Test
	void importRejectsAFileJustOver50MBWithA4xxProblemDetail() throws Exception {
		HttpResponse<String> response = uploadCsv(50 * MB + 10 * 1024);
		assertThat(response.statusCode()).isBetween(400, 499);
		assertThat(response.headers().firstValue("Content-Type").orElse("")).contains("application/problem+json");
	}
}
