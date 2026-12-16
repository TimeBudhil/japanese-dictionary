package baddee.japanese_dictionary_services.lists.services;

import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import org.springframework.stereotype.Component;

import baddee.japanese_dictionary_services.lists.ImportedRow;
import baddee.japanese_dictionary_services.lists.ImportedRows;
import baddee.japanese_dictionary_services.lists.InvalidImportException;

/**
 * Reads an uploaded CSV, TSV or Anki deck into rows (R19.1, D171). Stateless: the bytes are parsed and
 * dropped; an Anki deck's SQLite collection is unpacked to a temp file that is deleted before returning.
 * A file whose first two header cells are {@code type} and {@code id} (this app's own export, D176)
 * has its header split off; any other file has no header and every row is data.
 */
@Component
public class ListImporter {

	private static final String TOO_MANY = "The file has more than 50,000 rows.";
	private static final String UNSUPPORTED = "Unsupported file type: use a .csv, .tsv or .apkg file.";
	/** Anki separates a note's fields with this character. */
	private static final char ANKI_FIELD_SEPARATOR = '\u001f';

	public ImportedRows read(String filename, byte[] bytes) {
		String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
		if (name.endsWith(".csv")) {
			return delimited(bytes, ',');
		}
		if (name.endsWith(".tsv")) {
			return delimited(bytes, '\t');
		}
		if (name.endsWith(".apkg")) {
			return anki(bytes);
		}
		throw new InvalidImportException(UNSUPPORTED);
	}

	private ImportedRows delimited(byte[] bytes, char delimiter) {
		String text = decode(bytes);
		if (text.startsWith("﻿")) {
			text = text.substring(1);
		}
		List<ImportedRow> records = new ArrayList<>();
		List<String> cells = new ArrayList<>();
		StringBuilder cell = new StringBuilder();
		boolean quoted = false;
		boolean wasQuoted = false;
		int line = 1;
		int recordLine = 1;
		for (int i = 0; i < text.length(); i++) {
			char c = text.charAt(i);
			if (quoted) {
				if (c == '"') {
					if (i + 1 < text.length() && text.charAt(i + 1) == '"') {
						cell.append('"');
						i++;
					} else {
						quoted = false;
					}
				} else {
					if (c == '\n') {
						line++;
					}
					cell.append(c);
				}
			} else if (c == '"' && cell.isEmpty() && !wasQuoted) {
				quoted = true;
				wasQuoted = true;
			} else if (c == delimiter) {
				cells.add(cell.toString());
				cell.setLength(0);
				wasQuoted = false;
			} else if (c == '\n' || c == '\r') {
				if (c == '\r' && i + 1 < text.length() && text.charAt(i + 1) == '\n') {
					i++;
				}
				endRecord(records, cells, cell, recordLine);
				wasQuoted = false;
				line++;
				recordLine = line;
			} else {
				cell.append(c);
			}
		}
		if (quoted) {
			throw new InvalidImportException("The file has a quoted cell that is never closed (starting on line " + recordLine + ").");
		}
		endRecord(records, cells, cell, recordLine);
		return split(records);
	}

	/** Closes the current record; a completely empty line is skipped. */
	private void endRecord(List<ImportedRow> records, List<String> cells, StringBuilder cell, int recordLine) {
		if (cells.isEmpty() && cell.isEmpty()) {
			return;
		}
		cells.add(cell.toString());
		cell.setLength(0);
		records.add(new ImportedRow(recordLine, List.copyOf(cells)));
		cells.clear();
		if (records.size() > ImportedRows.MAX_ROWS + 1) {
			throw new InvalidImportException(TOO_MANY);
		}
	}

	private ImportedRows split(List<ImportedRow> records) {
		if (!records.isEmpty()) {
			List<String> first = records.get(0).cells();
			if (first.size() >= 2 && first.get(0).equals("type") && first.get(1).equals("id")) {
				return limited(first, records.subList(1, records.size()));
			}
		}
		return limited(List.of(), records);
	}

	private ImportedRows limited(List<String> header, List<ImportedRow> rows) {
		if (rows.size() > ImportedRows.MAX_ROWS) {
			throw new InvalidImportException(TOO_MANY);
		}
		return new ImportedRows(header, List.copyOf(rows));
	}

	private String decode(byte[] bytes) {
		try {
			return StandardCharsets.UTF_8.newDecoder()
					.onMalformedInput(CodingErrorAction.REPORT)
					.onUnmappableCharacter(CodingErrorAction.REPORT)
					.decode(java.nio.ByteBuffer.wrap(bytes)).toString();
		} catch (CharacterCodingException e) {
			throw new InvalidImportException("The file is not valid UTF-8 text.");
		}
	}

	private ImportedRows anki(byte[] bytes) {
		Path dir = null;
		try {
			dir = Files.createTempDirectory("anki-import");
			Path collection = dir.resolve("collection");
			if (!extractCollection(bytes, collection)) {
				throw new InvalidImportException("The Anki deck has no collection.");
			}
			return notes(collection);
		} catch (IOException | SQLException e) {
			throw new InvalidImportException("The Anki deck could not be read.");
		} finally {
			deleteQuietly(dir);
		}
	}

	/** Most a zstd collection may expand to, so a small crafted file cannot fill the disk. */
	private static final long MAX_COLLECTION_BYTES = 1024L * 1024L * 1024L;
	private static final String TOO_NEW = "The Anki deck was made by a newer version of Anki than this app can read. "
			+ "Export it again with \"Support older Anki versions\" ticked.";

	/**
	 * Copies the newest collection in the zip to {@code target}: {@code collection.anki21b} (zstd-compressed
	 * SQLite, current Anki), else {@code .anki21}, else the legacy {@code .anki2}. Current Anki writes a stub
	 * {@code .anki2} beside the real {@code .anki21b}, so the newest one wins whatever the zip order.
	 */
	private boolean extractCollection(byte[] bytes, Path target) throws IOException {
		byte[] anki21b = null;
		byte[] anki21 = null;
		byte[] anki2 = null;
		try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(bytes))) {
			ZipEntry entry;
			while ((entry = zip.getNextEntry()) != null) {
				switch (entry.getName()) {
					case "collection.anki21b" -> anki21b = zip.readAllBytes();
					case "collection.anki21" -> anki21 = zip.readAllBytes();
					case "collection.anki2" -> anki2 = zip.readAllBytes();
					default -> { }
				}
			}
		} catch (java.util.zip.ZipException e) {
			throw new InvalidImportException("The file is not an Anki deck (not a zip).");
		}
		if (anki21b != null) {
			decompress(anki21b, target);
			return true;
		}
		byte[] legacy = anki21 != null ? anki21 : anki2;
		if (legacy == null) {
			return false;
		}
		Files.write(target, legacy);
		return true;
	}

	private void decompress(byte[] compressed, Path target) throws IOException {
		try (var in = new com.github.luben.zstd.ZstdInputStream(new ByteArrayInputStream(compressed));
				var out = Files.newOutputStream(target)) {
			byte[] buffer = new byte[64 * 1024];
			long total = 0;
			for (int n = in.read(buffer); n >= 0; n = in.read(buffer)) {
				total += n;
				if (total > MAX_COLLECTION_BYTES) {
					throw new InvalidImportException("The Anki deck is too large to read.");
				}
				out.write(buffer, 0, n);
			}
		} catch (IOException e) {
			// not zstd, or a zstd format this library does not know: made by a newer Anki
			throw new InvalidImportException(TOO_NEW);
		}
	}

	private ImportedRows notes(Path collection) throws SQLException {
		List<ImportedRow> rows = new ArrayList<>();
		try (Connection c = DriverManager.getConnection("jdbc:sqlite:" + collection);
				Statement s = c.createStatement();
				ResultSet rs = s.executeQuery("select flds from notes order by id")) {
			int line = 1;
			while (rs.next()) {
				rows.add(new ImportedRow(line++, List.of(rs.getString(1).split(String.valueOf(ANKI_FIELD_SEPARATOR), -1))));
				if (rows.size() > ImportedRows.MAX_ROWS) {
					throw new InvalidImportException(TOO_MANY);
				}
			}
		}
		return new ImportedRows(List.of(), rows);
	}

	private void deleteQuietly(Path dir) {
		if (dir == null) {
			return;
		}
		try (var files = Files.walk(dir)) {
			files.sorted(java.util.Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
		} catch (IOException ignored) {
			// a leftover temp file is harmless
		}
	}
}
