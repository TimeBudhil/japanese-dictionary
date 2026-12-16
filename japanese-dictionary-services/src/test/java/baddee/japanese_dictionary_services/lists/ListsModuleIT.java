package baddee.japanese_dictionary_services.lists;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.time.Duration;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import java.io.BufferedOutputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Arrays;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.MediaType;

import baddee.japanese_dictionary_services.support.IntegrationTest;

/** Checks the word-list part of R8.1 and R8.2, and the import upload (R19.3, D168), over HTTP against the seed data (D99, D160). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ListsModuleIT extends IntegrationTest {

	private static final String BASE = "/api/v1/lists";

	@Test
	void catalogueListsEveryWordListSlug() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].slug", hasItems("common-words", "pos-noun", "pos-verb-ichidan",
						"pos-adjective-i", "pos-adjective-na", "pos-adverb", "expressions", "slang")))
				.andExpect(jsonPath("$[0].title").isString())
				.andExpect(jsonPath("$[0].kind").value("WORDS"));
	}

	@Test
	void unknownSlugIsA404ProblemDetail() throws Exception {
		mockMvc.perform(get(BASE + "/no-such-list"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void writesAreMethodNotAllowed() throws Exception {
		mockMvc.perform(post(BASE + "/slang")).andExpect(status().isMethodNotAllowed());
		mockMvc.perform(delete(BASE + "/slang")).andExpect(status().isMethodNotAllowed());
		mockMvc.perform(post(BASE)).andExpect(status().isMethodNotAllowed());
	}

	@Test
	void slangListHoldsOnlySlangWordsWithTheSearchHitFields() throws Exception {
		mockMvc.perform(get(BASE + "/slang"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", hasItems(1012840, 1467640)))
				.andExpect(jsonPath("$.content", hasSize(2)))
				.andExpect(jsonPath("$.content[0].entSeq").isNumber())
				.andExpect(jsonPath("$.content[0].tier").isString())
				.andExpect(jsonPath("$.content[0].common").isBoolean());
	}

	@Test
	void commonWordsListHoldsOnlyCommonWords() throws Exception {
		mockMvc.perform(get(BASE + "/common-words"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements", greaterThan(0)))
				.andExpect(jsonPath("$.content[*].common", everyItem(is(true))))
				.andExpect(jsonPath("$.content[*].entSeq", hasItem(1358280)));
	}

	@Test
	void partOfSpeechListFiltersByCode() throws Exception {
		mockMvc.perform(get(BASE + "/pos-verb-ichidan"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", hasItem(1358280)))
				.andExpect(jsonPath("$.content[*].entSeq", everyItem(is(1358280))));
	}

	@Test
	void listWithNoCodeInTheDataIsAnEmptyPage() throws Exception {
		mockMvc.perform(get(BASE + "/pos-adjective-na"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(0)));
	}

	@Test
	void sizeOver100IsA400() throws Exception {
		mockMvc.perform(get(BASE + "/slang").param("size", "101")).andExpect(status().isBadRequest());
	}

	@Test
	void catalogueListsTheKanjiListsWithKindKanji() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].slug", hasItems("joyo-grade-1", "joyo-grade-8", "joyo", "old-jlpt-4",
						"old-jlpt-1", "kanji-frequency")))
				.andExpect(jsonPath("$[?(@.slug=='joyo-grade-1')].kind").value("KANJI"));
	}

	@Test
	void jouyouGrade1ListHoldsOnlyGrade1Kanji() throws Exception {
		mockMvc.perform(get(BASE + "/joyo-grade-1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", containsInAnyOrder("日", "本", "学", "校", "休")))
				.andExpect(jsonPath("$.content[*].grade", everyItem(is(1))));
	}

	@Test
	void kanjiEntriesCarryTheKanjiSummaryFields() throws Exception {
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("size", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("日"))
				.andExpect(jsonPath("$.content[0].onyomi").isArray())
				.andExpect(jsonPath("$.content[0].kunyomi").isArray())
				.andExpect(jsonPath("$.content[0].meanings").isArray())
				.andExpect(jsonPath("$.content[0].strokeCount").value(4))
				.andExpect(jsonPath("$.content[0].grade").value(1))
				.andExpect(jsonPath("$.content[0].joyo").value(true))
				.andExpect(jsonPath("$.content[0].frequency").value(1))
				.andExpect(jsonPath("$.content[0].strokePaths").doesNotExist());
	}

	@Test
	void jouyouListHoldsOnlyJouyouKanjiAndSecondaryGradeListHoldsGrade8() throws Exception {
		mockMvc.perform(get(BASE + "/joyo"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].joyo", everyItem(is(true))))
				.andExpect(jsonPath("$.content[*].character", not(hasItem("㐆"))));
		mockMvc.perform(get(BASE + "/joyo-grade-8"))
				.andExpect(jsonPath("$.content[*].character", contains("猫")));
	}

	@Test
	void oldJlptListHoldsOnlyThatLevel() throws Exception {
		mockMvc.perform(get(BASE + "/old-jlpt-3"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].character", contains("体")));
		mockMvc.perform(get(BASE + "/old-jlpt-4"))
				.andExpect(jsonPath("$.page.totalElements").value(8));
	}

	@Test
	void frequencyListIsOrderedMostFrequentFirstAndSkipsUnranked() throws Exception {
		mockMvc.perform(get(BASE + "/kanji-frequency"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].character").value("日"))
				.andExpect(jsonPath("$.content[1].character").value("本"))
				.andExpect(jsonPath("$.content[*].frequency", everyItem(notNullValue())))
				.andExpect(jsonPath("$.content[*].character", not(hasItem("㐆"))));
	}

	@Test
	void kanjiListPagesWithPageAndSize() throws Exception {
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("size", "2").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(2)))
				.andExpect(jsonPath("$.page.totalElements").value(5))
				.andExpect(jsonPath("$.page.number").value(1));
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("size", "101")).andExpect(status().isBadRequest());
		mockMvc.perform(get(BASE + "/joyo-grade-1").param("page", "-1")).andExpect(status().isBadRequest());
	}

	@Test
	void catalogueListsTheSubjectAndDialectLists() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(jsonPath("$[*].slug", hasItems("field-medicine", "dialect-kansai")))
				.andExpect(jsonPath("$[?(@.slug=='field-medicine')].kind").value("WORDS"));
	}

	@Test
	void medicineListHoldsOnlyWordsTaggedWithTheMedicineSubject() throws Exception {
		mockMvc.perform(get(BASE + "/field-medicine"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1016840)))
				.andExpect(jsonPath("$.content[0].tier").isString())
				.andExpect(jsonPath("$.content[0].common").value(true))
				.andExpect(jsonPath("$.page.totalElements").value(1));
	}

	@Test
	void kansaiListHoldsOnlyWordsTaggedWithTheKansaiDialect() throws Exception {
		mockMvc.perform(get(BASE + "/dialect-kansai"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1158880)))
				.andExpect(jsonPath("$.page.totalElements").value(1));
	}

	@Test
	void jlptN5ListIsNonEmptyAndHoldsOnlyLevel5Words() throws Exception {
		mockMvc.perform(get(BASE + "/jlpt-n5"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.page.totalElements").value(8))
				.andExpect(jsonPath("$.content[*].entSeq",
						contains(1000420, 1158880, 1206730, 1206900, 1343950, 1358280, 1467640, 1579110)))
				.andExpect(jsonPath("$.content[0].tier").isString())
				.andExpect(jsonPath("$.content[0].common").isBoolean());
	}

	@Test
	void jlptListsExistForN4ToN1AndHoldOnlyTheirOwnLevel() throws Exception {
		mockMvc.perform(get(BASE))
				.andExpect(jsonPath("$[*].slug", hasItems("jlpt-n5", "jlpt-n4", "jlpt-n3", "jlpt-n2", "jlpt-n1")))
				.andExpect(jsonPath("$[?(@.slug=='jlpt-n4')].kind").value("WORDS"));
		mockMvc.perform(get(BASE + "/jlpt-n3"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1582710)));
		mockMvc.perform(get(BASE + "/jlpt-n4"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].entSeq", contains(1293780)));
		for (String slug : new String[] { "jlpt-n2", "jlpt-n1" }) {
			mockMvc.perform(get(BASE + "/" + slug))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.content", hasSize(0)));
		}
	}

	@Test
	void jlptListPagesWithPageAndSize() throws Exception {
		mockMvc.perform(get(BASE + "/jlpt-n5").param("size", "4").param("page", "1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(4)))
				.andExpect(jsonPath("$.page.number").value(1));
		mockMvc.perform(get(BASE + "/jlpt-n5").param("size", "101")).andExpect(status().isBadRequest());
	}

	// Export (R18.2, D171): POST /api/v1/lists/export, stateless, UTF-8 with a BOM.

	private static final String MIXED_EXPORT = """
			{"format":"%s","entries":[
			  {"type":"kanji","id":"猫"},
			  {"type":"name","id":"5543705"},
			  {"type":"vocabulary","id":"1358280"},
			  {"type":"sentence","id":"170682"}],
			 "fields":{"vocabulary":["word","furigana","meanings"],"kanji":["character","on","meanings"],
			  "name":["writing","translation"],"sentence":["japanese","english"]}}""";

	@Test
	void aMixedListExportsAsCsvWithABomAHeaderAndJapaneseIntact() throws Exception {
		byte[] file = mockMvc.perform(post(BASE + "/export").contentType(MediaType.APPLICATION_JSON)
				.content(MIXED_EXPORT.formatted("csv")))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("text/csv"))
				.andReturn().getResponse().getContentAsByteArray();

		assertThat(file).startsWith(0xEF, 0xBB, 0xBF);
		String[] lines = new String(file, StandardCharsets.UTF_8).split("\r\n");
		assertThat(lines[0]).isEqualTo("\uFEFFtype,id,word,furigana,meanings,character,on,writing,translation,japanese,english");
		assertThat(lines).hasSize(5);
		assertThat(lines[1]).startsWith("kanji,猫,,,cat,猫,ビョウ");
		assertThat(lines[2]).startsWith("name,5543705,,,,,,田中,Tanaka");
		assertThat(lines[3]).startsWith("vocabulary,1358280,食べる,食[た]べる,to eat");
		assertThat(lines[4]).contains("最近の猫はネズミを食べない。");
	}

	@Test
	void theTsvMatchesTheCsvWithTabs() throws Exception {
		String tsv = mockMvc.perform(post(BASE + "/export").contentType(MediaType.APPLICATION_JSON)
				.content(MIXED_EXPORT.formatted("tsv")))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("text/tab-separated-values"))
				.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

		assertThat(tsv).startsWith("\uFEFFtype\tid\tword\tfurigana\tmeanings\tcharacter\ton\twriting\ttranslation\tjapanese\tenglish\r\n");
		assertThat(tsv).contains("vocabulary\t1358280\t食べる\t食[た]べる\tto eat");
	}

	@Test
	void anUnknownFieldIsA400ProblemDetail() throws Exception {
		mockMvc.perform(post(BASE + "/export").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"format":"csv","entries":[{"type":"vocabulary","id":"1358280"}],"fields":{"vocabulary":["word","bogus"]}}"""))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("bogus")));
	}

	@Test
	void aBrowserPostFromTheAppOriginPassesCorsWithoutACsrfToken() throws Exception {
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options(BASE + "/export")
				.header("Origin", "http://localhost:5173").header("Access-Control-Request-Method", "POST")
				.header("Access-Control-Request-Headers", "content-type"))
				.andExpect(status().isOk());
		mockMvc.perform(post(BASE + "/export").header("Origin", "http://localhost:5173")
				.contentType(MediaType.APPLICATION_JSON).content(MIXED_EXPORT.formatted("csv")))
				.andExpect(status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
						.string("Access-Control-Allow-Origin", "http://localhost:5173"));
	}

	/** N4.4: 1,000 entries with every name field, built from the database, in under 10 s (the browser adds the download). */
	@Test
	void aThousandEntryListExportsInUnderTenSeconds() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into name_entry (ent_seq, kanji, readings, name_types, translations, retired_at)"
					+ " select 9100000 + g, array['名前' || g], array['なまえ'], array['given name or forename, gender not specified'],"
					+ " array['Name ' || g], now() from generate_series(1, 1000) g on conflict do nothing");
		}
		String entries = IntStream.rangeClosed(1, 1000).mapToObj(i -> "{\"type\":\"name\",\"id\":\"" + (9100000 + i) + "\"}")
				.collect(Collectors.joining(","));
		String body = "{\"format\":\"csv\",\"entries\":[" + entries
				+ "],\"fields\":{\"name\":[\"writing\",\"reading\",\"nameType\",\"translation\"]}}";

		long start = System.nanoTime();
		byte[] file = mockMvc.perform(post(BASE + "/export").contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
		Duration took = Duration.ofNanos(System.nanoTime() - start);

		assertThat(new String(file, StandardCharsets.UTF_8).split("\r\n")).hasSize(1001);
		assertThat(took).isLessThan(Duration.ofSeconds(10));
	}

	/** R18.1 over HTTP on seed data: a mixed four-type list becomes a deck of four notes with the chosen fields. */
	@Test
	void aMixedListExportsAsAnApkgWithOneNotePerEntry() throws Exception {
		byte[] file = mockMvc.perform(post(BASE + "/export").contentType(MediaType.APPLICATION_JSON).content("""
				{"format":"apkg","entries":[{"type":"kanji","id":"猫"},{"type":"name","id":"5543705"},
				 {"type":"vocabulary","id":"1358280"},{"type":"sentence","id":"170682"}],
				 "fields":{"vocabulary":["word","meanings"],"kanji":["character","on","meanings"],
				 "name":["writing","translation"],"sentence":["japanese","english"]},
				 "backFields":{"vocabulary":["meanings"],"kanji":["on","meanings"],"name":["translation"],"sentence":["english"]}}"""))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("application/apkg"))
				.andReturn().getResponse().getContentAsByteArray();

		java.nio.file.Path db = java.nio.file.Files.createTempFile("it", ".anki2");
		try (java.util.zip.ZipInputStream zip = new java.util.zip.ZipInputStream(new java.io.ByteArrayInputStream(file))) {
			for (java.util.zip.ZipEntry e = zip.getNextEntry(); e != null; e = zip.getNextEntry()) {
				if (e.getName().equals("collection.anki2")) {
					java.nio.file.Files.write(db, zip.readAllBytes());
				}
			}
		}
		try (Connection c = DriverManager.getConnection("jdbc:sqlite:" + db); Statement st = c.createStatement();
				java.sql.ResultSet rs = st.executeQuery("select flds from notes order by id")) {
			java.util.List<String> notes = new java.util.ArrayList<>();
			while (rs.next()) {
				notes.add(rs.getString(1));
			}
			assertThat(notes).hasSize(4);
			assertThat(notes.get(0)).startsWith("猫\u001fビョウ");
			assertThat(notes.get(2)).startsWith("食べる\u001fto eat");
			assertThat(notes.get(3)).startsWith("最近の猫はネズミを食べない。\u001fModern cats");
		} finally {
			java.nio.file.Files.deleteIfExists(db);
		}
	}

	@Test
	void anApkgWithNoFrontFieldIsA400ProblemDetail() throws Exception {
		mockMvc.perform(post(BASE + "/export").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"format":"apkg","entries":[{"type":"vocabulary","id":"1358280"}],
						 "fields":{"vocabulary":["word"]},"backFields":{"vocabulary":["word"]}}"""))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("front")));
	}

	/** N4.4 for the deck: 1,000 name entries, front and back, built from the database in under 10 s. */
	@Test
	void aThousandEntryAnkiDeckExportsInUnderTenSeconds() throws Exception {
		try (Connection c = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(),
				postgres.getPassword()); Statement st = c.createStatement()) {
			st.execute("insert into name_entry (ent_seq, kanji, readings, name_types, translations, retired_at)"
					+ " select 9100000 + g, array['名前' || g], array['なまえ'], array['given name or forename, gender not specified'],"
					+ " array['Name ' || g], now() from generate_series(1, 1000) g on conflict do nothing");
		}
		String entries = IntStream.rangeClosed(1, 1000).mapToObj(i -> "{\"type\":\"name\",\"id\":\"" + (9100000 + i) + "\"}")
				.collect(Collectors.joining(","));
		String body = "{\"format\":\"apkg\",\"entries\":[" + entries
				+ "],\"fields\":{\"name\":[\"writing\",\"reading\",\"nameType\",\"translation\"]},"
				+ "\"backFields\":{\"name\":[\"reading\",\"nameType\",\"translation\"]}}";

		long start = System.nanoTime();
		byte[] file = mockMvc.perform(post(BASE + "/export").contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
		Duration took = Duration.ofNanos(System.nanoTime() - start);

		assertThat(file).startsWith('P', 'K');
		assertThat(took).isLessThan(Duration.ofSeconds(10));
	}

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
