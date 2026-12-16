package baddee.japanese_dictionary_services.lists.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import baddee.japanese_dictionary_services.lists.ImportedRows;

import baddee.japanese_dictionary_services.lists.ExportRequest;
import baddee.japanese_dictionary_services.lists.ListSummary;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.vocabulary.VocabCandidate;

/**
 * List endpoints: premade lists are read-only (R8.1, D11), so only {@code GET} is mapped on them and a
 * write is a 405. {@code POST /export} is a stateless file conversion that stores nothing (R18.2, D171).
 */
@RestController
@RequestMapping("/api/v1/lists")
public class ListsController {

	private final ListsApi lists;

	public ListsController(ListsApi lists) {
		this.lists = lists;
	}

	/** The catalogue of every list. */
	@GetMapping
	public List<ListSummary> catalogue() {
		return lists.catalogue();
	}

	/** The word of the day (R10.1). A literal path, so it wins over {@code /{slug}}. 404 if no word is common. */
	@GetMapping("/word-of-the-day")
	public VocabCandidate wordOfTheDay() {
		return lists.wordOfTheDay().orElseThrow(() -> new ListNotFoundException("word-of-the-day"));
	}

	/** One list as a page (D28). 404 if the slug is unknown. */
	@GetMapping("/{slug}")
	public Page<?> list(@PathVariable String slug,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
		return lists.findPage(slug, PageRequest.of(page, size))
				.orElseThrow(() -> new ListNotFoundException(slug));
	}

	/** The export file for a list's entry ids and field choices (R18.2, D171). A literal path, so it wins over {@code /{slug}}. */
	@PostMapping("/export")
	public ResponseEntity<byte[]> export(@Valid @RequestBody ExportRequest request) {
		byte[] file = lists.export(request);
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(request.format().mediaType() + ";charset=UTF-8"))
				.header(HttpHeaders.CONTENT_DISPOSITION,
						ContentDisposition.attachment().filename("list." + request.format().extension()).build().toString())
				.body(file);
	}

	/** The rows of an uploaded CSV, TSV or Anki deck, stored nowhere (R19.1, D171). A multipart POST with a {@code file} part. */
	@PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ImportedRows importFile(@RequestParam("file") MultipartFile file) throws IOException {
		return lists.importFile(file.getOriginalFilename(), file.getBytes());
	}
}
