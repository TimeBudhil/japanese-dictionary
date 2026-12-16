package baddee.japanese_dictionary_services.lists.services;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;

import org.springframework.stereotype.Component;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.kanji.KanjiDetail;
import baddee.japanese_dictionary_services.lists.EntryType;
import baddee.japanese_dictionary_services.lists.ExportEntry;
import baddee.japanese_dictionary_services.lists.ExportFormat;
import baddee.japanese_dictionary_services.lists.ExportRequest;
import baddee.japanese_dictionary_services.lists.InvalidExportException;
import baddee.japanese_dictionary_services.names.NameDetail;
import baddee.japanese_dictionary_services.names.NamesApi;
import baddee.japanese_dictionary_services.sentences.SentenceDetail;
import baddee.japanese_dictionary_services.sentences.SentenceSegment;
import baddee.japanese_dictionary_services.sentences.SentencesApi;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabSense;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/**
 * Builds the CSV or TSV export from entry ids and field choices (R18.2, D171). Stateless: it reads
 * the four dictionary modules through their public APIs and stores nothing.
 *
 * <p>The file is UTF-8 with a BOM and a header row. The first two columns are always {@code type}
 * and {@code id}, so a file this app exported can be imported back exactly (D176); then one column
 * per distinct chosen field, in the order the types' fields were chosen. Two types that choose a
 * field of the same name (for example {@code meanings}) share its column. An entry the dictionary
 * does not know keeps its row, with empty fields.
 */
@Component
public class ListExporter {

	private static final String BOM = "﻿";
	private static final String LINE_END = "\r\n";
	/** Ids are read from the other modules this many at a time (their batch limit, D177). */
	private static final int BATCH = 100;
	private static final String LIST_SEPARATOR = "; ";

	private static final Map<EntryType, Set<String>> OFFERED = Map.of(
			EntryType.VOCABULARY, Set.of("word", "furigana", "readings", "meanings", "pos", "common"),
			EntryType.KANJI, Set.of("character", "on", "kun", "meanings", "strokes", "grade", "joyo", "strokeOrder"),
			EntryType.NAME, Set.of("writing", "reading", "nameType", "translation"),
			EntryType.SENTENCE, Set.of("japanese", "furigana", "english"));

	private final ApkgWriter apkg = new ApkgWriter(Clock.systemUTC());
	private final VocabularyApi vocabulary;
	private final KanjiApi kanji;
	private final NamesApi names;
	private final SentencesApi sentences;

	public ListExporter(VocabularyApi vocabulary, KanjiApi kanji, NamesApi names, SentencesApi sentences) {
		this.vocabulary = vocabulary;
		this.kanji = kanji;
		this.names = names;
		this.sentences = sentences;
	}

	public byte[] export(ExportRequest request) {
		validate(request);
		return request.format() == ExportFormat.APKG ? exportApkg(request) : exportText(request);
	}

	/**
	 * The Anki deck (R18.1): one note per entry, in list order, whose Front and Back hold the chosen
	 * fields, one per line, with the fields in {@code backFields} on the back and the rest on the front.
	 */
	private byte[] exportApkg(ExportRequest request) {
		Map<EntryType, List<String>> fields = chosenByType(request);
		Map<EntryType, Map<String, Map<String, String>>> values = new HashMap<>();
		fields.forEach((type, chosen) -> values.put(type, load(type, ids(request.entries(), type), chosen)));
		List<ApkgWriter.Note> notes = new ArrayList<>();
		for (ExportEntry entry : request.entries()) {
			Map<String, String> known = values.get(entry.type()).getOrDefault(entry.id(), Map.of());
			List<String> back = request.backFields().getOrDefault(entry.type(), List.of());
			List<String> front = new ArrayList<>();
			List<String> backValues = new ArrayList<>();
			for (String field : fields.get(entry.type())) {
				(back.contains(field) ? backValues : front).add(html(field, known.getOrDefault(field, "")));
			}
			notes.add(new ApkgWriter.Note(entry.type().json() + ":" + entry.id(),
					lines(front), lines(backValues)));
		}
		return apkg.write(notes);
	}

	/** A field's value as Anki HTML: text is escaped; the stroke-order image is already markup. */
	private static String html(String field, String value) {
		return "strokeOrder".equals(field) ? value
				: value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
	}

	private static String lines(List<String> values) {
		return String.join("<br>", values.stream().filter(v -> !v.isEmpty()).toList());
	}

	private static Map<EntryType, List<String>> chosenByType(ExportRequest request) {
		Map<EntryType, List<String>> fields = new LinkedHashMap<>();
		for (EntryType type : EntryType.values()) {
			if (request.entries().stream().anyMatch(e -> e.type() == type)) {
				fields.put(type, request.fields().get(type));
			}
		}
		return fields;
	}

	private byte[] exportText(ExportRequest request) {
		Map<EntryType, List<String>> fields = chosenByType(request);
		List<String> columns = new ArrayList<>(new LinkedHashSet<>(fields.values().stream().flatMap(List::stream).toList()));

		Map<EntryType, Map<String, Map<String, String>>> values = new HashMap<>();
		fields.forEach((type, chosen) -> values.put(type, load(type, ids(request.entries(), type), chosen)));

		char delimiter = request.format().delimiter();
		StringBuilder out = new StringBuilder(BOM);
		List<String> header = new ArrayList<>(List.of("type", "id"));
		header.addAll(columns);
		row(out, header, delimiter);
		for (ExportEntry entry : request.entries()) {
			Map<String, String> known = values.get(entry.type()).getOrDefault(entry.id(), Map.of());
			List<String> cells = new ArrayList<>(List.of(entry.type().json(), entry.id()));
			for (String column : columns) {
				cells.add(fields.get(entry.type()).contains(column) ? known.getOrDefault(column, "") : "");
			}
			row(out, cells, delimiter);
		}
		return out.toString().getBytes(StandardCharsets.UTF_8);
	}

	private static void validate(ExportRequest request) {
		request.fields().forEach((type, chosen) -> {
			List<String> unknown = chosen.stream().filter(f -> !OFFERED.get(type).contains(f)).toList();
			if (!unknown.isEmpty()) {
				throw new InvalidExportException("Unknown " + type.json() + " field(s): " + String.join(", ", unknown) + ".");
			}
		});
		request.backFields().forEach((type, back) -> {
			List<String> chosen = request.fields().getOrDefault(type, List.of());
			List<String> stray = back.stream().filter(f -> !chosen.contains(f)).toList();
			if (!stray.isEmpty()) {
				throw new InvalidExportException("Back field(s) not among the chosen " + type.json() + " fields: "
						+ String.join(", ", stray) + ".");
			}
		});
		for (ExportEntry entry : request.entries()) {
			List<String> chosen = request.fields().get(entry.type());
			if (chosen == null || chosen.isEmpty()) {
				throw new InvalidExportException("No fields chosen for " + entry.type().json() + " entries.");
			}
			if (request.format() == ExportFormat.APKG
					&& chosen.stream().allMatch(f -> request.backFields().getOrDefault(entry.type(), List.of()).contains(f))) {
				throw new InvalidExportException("No front field chosen for " + entry.type().json() + " entries.");
			}
			if (entry.type() != EntryType.KANJI && !entry.id().matches("\\d{1,18}")) {
				throw new InvalidExportException("Not a " + entry.type().json() + " id: " + entry.id() + ".");
			}
		}
	}

	private static List<String> ids(List<ExportEntry> entries, EntryType type) {
		return entries.stream().filter(e -> e.type() == type).map(ExportEntry::id).distinct().toList();
	}

	/** The chosen fields' values of each id of one type. */
	private Map<String, Map<String, String>> load(EntryType type, List<String> ids, List<String> chosen) {
		Map<String, Map<String, String>> byId = new HashMap<>();
		switch (type) {
			case VOCABULARY -> batches(ids, part -> vocabulary.findAllByEntSeq(part.stream().map(Long::valueOf).toList()))
					.forEach(v -> byId.put(String.valueOf(v.entSeq()), pick(chosen, vocabularyFields(v))));
			case KANJI -> batches(ids, part -> kanji.findAllByCharacter(part))
					.forEach(k -> byId.put(k.character(), pick(chosen, kanjiFields(k))));
			case NAME -> batches(ids, part -> names.findAllByEntSeq(part.stream().map(Long::valueOf).toList()))
					.forEach(n -> byId.put(String.valueOf(n.entSeq()), pick(chosen, nameFields(n))));
			case SENTENCE -> {
				batches(ids, part -> sentences.findAllById(part.stream().map(Long::valueOf).toList()))
						.forEach(s -> byId.put(String.valueOf(s.id()), pick(chosen, sentenceFields(s))));
				if (chosen.contains("furigana")) {
					byId.forEach((id, row) -> row.put("furigana", sentenceFurigana(Long.parseLong(id))));
				}
			}
		}
		return byId;
	}

	private static <T> List<T> batches(List<String> ids, Function<List<String>, List<T>> read) {
		List<T> all = new ArrayList<>();
		for (int from = 0; from < ids.size(); from += BATCH) {
			all.addAll(read.apply(ids.subList(from, Math.min(ids.size(), from + BATCH))));
		}
		return all;
	}

	private static Map<String, String> pick(List<String> chosen, Map<String, String> all) {
		Map<String, String> picked = new HashMap<>();
		chosen.forEach(f -> picked.put(f, all.get(f)));
		return picked;
	}

	private static Map<String, String> vocabularyFields(VocabEntryDetail v) {
		String word = v.kanji().isEmpty() ? first(v.readings()) : v.kanji().get(0);
		List<String> pos = v.senses().stream().flatMap(s -> s.partsOfSpeech().stream()).distinct().toList();
		return Map.of(
				"word", word,
				"furigana", v.furigana().isEmpty() ? word : ruby(v.furigana().get(0).segments()),
				"readings", String.join(LIST_SEPARATOR, v.readings()),
				"meanings", String.join(LIST_SEPARATOR, v.senses().stream().map(VocabSense::glosses).flatMap(List::stream).toList()),
				"pos", String.join(", ", pos),
				"common", String.valueOf(v.common()));
	}

	private static Map<String, String> kanjiFields(KanjiDetail k) {
		Map<String, String> m = new HashMap<>();
		m.put("character", k.character());
		m.put("on", String.join(LIST_SEPARATOR, k.onyomi()));
		m.put("kun", String.join(LIST_SEPARATOR, k.kunyomi()));
		m.put("meanings", String.join(LIST_SEPARATOR, k.meanings()));
		m.put("strokes", k.strokeCount() == null ? "" : String.valueOf(k.strokeCount()));
		m.put("grade", k.grade() == null ? "" : String.valueOf(k.grade()));
		m.put("joyo", String.valueOf(k.joyo()));
		m.put("strokeOrder", strokeOrderSvg(k.strokePaths()));
		return m;
	}

	/** The KanjiVG strokes as one SVG image, in stroke order; empty when there are none. */
	private static String strokeOrderSvg(List<String> paths) {
		if (paths.isEmpty()) {
			return "";
		}
		StringBuilder svg = new StringBuilder("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 109 109\">");
		paths.forEach(d -> svg.append("<path d=\"").append(d).append("\" fill=\"none\" stroke=\"black\" stroke-width=\"3\"/>"));
		return svg.append("</svg>").toString();
	}

	private static Map<String, String> nameFields(NameDetail n) {
		return Map.of(
				"writing", n.kanji().isEmpty() ? first(n.readings()) : n.kanji().get(0),
				"reading", String.join(LIST_SEPARATOR, n.readings()),
				"nameType", String.join(LIST_SEPARATOR, n.nameTypes()),
				"translation", String.join(LIST_SEPARATOR, n.translations()));
	}

	private static Map<String, String> sentenceFields(SentenceDetail s) {
		Map<String, String> m = new HashMap<>();
		m.put("japanese", s.japanese());
		m.put("english", s.english() == null ? "" : s.english());
		return m;
	}

	/** The sentence's words, each with its furigana when its surface is its dictionary form; the rest as written. */
	private String sentenceFurigana(long id) {
		return sentences.findWithSegmentsById(id).map(s -> {
			StringBuilder out = new StringBuilder();
			for (SentenceSegment seg : s.segments()) {
				boolean ruby = !seg.furigana().isEmpty() && seg.surface().equals(seg.dictionaryForm());
				out.append(ruby ? ruby(seg.furigana()) : seg.surface());
			}
			return out.toString();
		}).orElse("");
	}

	/** Anki-style ruby: {@code 食[た]べる}. */
	private static String ruby(List<FuriganaSegment> segments) {
		StringBuilder out = new StringBuilder();
		for (FuriganaSegment s : segments) {
			out.append(s.text());
			if (s.reading() != null) {
				out.append('[').append(s.reading()).append(']');
			}
		}
		return out.toString();
	}

	private static String first(List<String> values) {
		return Optional.ofNullable(values).filter(v -> !v.isEmpty()).map(v -> v.get(0)).orElse("");
	}

	private static void row(StringBuilder out, List<String> cells, char delimiter) {
		for (int i = 0; i < cells.size(); i++) {
			if (i > 0) {
				out.append(delimiter);
			}
			out.append(cell(cells.get(i) == null ? "" : cells.get(i), delimiter));
		}
		out.append(LINE_END);
	}

	private static String cell(String value, char delimiter) {
		boolean quote = value.indexOf(delimiter) >= 0 || value.indexOf('"') >= 0 || value.indexOf('\n') >= 0
				|| value.indexOf('\r') >= 0;
		return quote ? '"' + value.replace("\"", "\"\"") + '"' : value;
	}
}
