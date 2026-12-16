package baddee.japanese_dictionary_services.vocabulary.integration;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import baddee.japanese_dictionary_services.support.IntegrationTest;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;

/** R35.1: every exact homograph of a writing comes back, so the one the reading picks is never cut off. */
class VocabExactHomographsIT extends IntegrationTest {

	private static final long FIRST_ID = 9_300_001L;
	private static final int HOMOGRAPHS = 15;

	@Autowired
	private VocabSearchClient client;

	@Test
	void aReadingMatchedHomographBeyondTheTenthIsStillReturned() throws Exception {
		// Same writing, all common, so they tie on score and common and sort by id; the last id is the
		// one a reading-matching import row would pick, and it sits beyond the 10th.
		for (int i = 0; i < HOMOGRAPHS; i++) {
			put(FIRST_ID + i, "同形試験", "どうけい" + i);
		}
		Map<String, List<VocabCandidate>> found = client.findExactCandidates(List.of("同形試験"));

		assertThat(found.get("同形試験")).extracting(VocabCandidate::entSeq)
				.hasSize(HOMOGRAPHS).contains(FIRST_ID + HOMOGRAPHS - 1);
	}

	@AfterEach
	void cleanUp() throws Exception {
		for (int i = 0; i < HOMOGRAPHS; i++) {
			send("DELETE", "/vocab/_doc/" + (FIRST_ID + i) + "?refresh=true", null);
		}
	}

	private static void put(long id, String writing, String reading) throws Exception {
		send("PUT", "/vocab/_doc/" + id + "?refresh=true", "{\"id\":\"" + id + "\",\"kanji\":[\"" + writing
				+ "\"],\"readings\":[\"" + reading + "\"],\"glosses\":[\"homograph test\"],\"common\":true,"
				+ "\"pos\":[\"n\"],\"misc\":[]}");
	}

	private static void send(String method, String path, String json) throws Exception {
		HttpRequest request = HttpRequest.newBuilder(URI.create(elasticsearchUrl() + path))
				.header("Content-Type", "application/json")
				.method(method, json == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(json))
				.build();
		HttpResponse<String> r = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
		if (r.statusCode() / 100 != 2 && r.statusCode() != 404) {
			throw new IllegalStateException(r.statusCode() + " " + r.body());
		}
	}
}
