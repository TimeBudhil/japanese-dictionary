package baddee.japanese_dictionary_services.lists.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import baddee.japanese_dictionary_services.lists.ImportedRow;
import baddee.japanese_dictionary_services.lists.ImportedRows;
import baddee.japanese_dictionary_services.lists.InvalidImportException;

/** Reads CSV, TSV and Anki decks into rows (R19.1, D171); nothing is stored. */
class ListImporterTests {

	private final ListImporter importer = new ListImporter();

	private static byte[] utf8(String s) {
		return s.getBytes(StandardCharsets.UTF_8);
	}

	@Test
	void readsACsvWithAnExportHeaderAndStripsTheBom() {
		ImportedRows rows = importer.read("list.csv",
				utf8("﻿type,id,word\r\nvocabulary,1358280,食べる\r\nkanji,食,食\r\n"));
		assertThat(rows.header()).containsExactly("type", "id", "word");
		assertThat(rows.rows()).containsExactly(
				new ImportedRow(2, List.of("vocabulary", "1358280", "食べる")),
				new ImportedRow(3, List.of("kanji", "食", "食")));
	}

	@Test
	void aFileWithoutTypeAndIdHeaderHasNoHeaderAndKeepsEveryRow() {
		ImportedRows rows = importer.read("words.csv", utf8("食べる,to eat\n飲む,to drink\n"));
		assertThat(rows.header()).isEmpty();
		assertThat(rows.rows()).extracting(ImportedRow::line).containsExactly(1, 2);
	}

	@Test
	void quotedCellsKeepCommasQuotesAndNewlinesAndLineNumbersCountFileLines() {
		ImportedRows rows = importer.read("a.csv", utf8("a,\"x, \"\"y\"\"\nz\"\nb,c\n"));
		assertThat(rows.rows().get(0).cells()).containsExactly("a", "x, \"y\"\nz");
		assertThat(rows.rows().get(1).line()).isEqualTo(3);
	}

	@Test
	void readsATsv() {
		ImportedRows rows = importer.read("a.tsv", utf8("type\tid\nname\t5000\n"));
		assertThat(rows.header()).containsExactly("type", "id");
		assertThat(rows.rows()).containsExactly(new ImportedRow(2, List.of("name", "5000")));
	}

	@Test
	void anUnterminatedQuoteIsRejected() {
		assertThatThrownBy(() -> importer.read("a.csv", utf8("a,\"b\n")))
				.isInstanceOf(InvalidImportException.class);
	}

	@Test
	void anUnknownExtensionIsRejected() {
		assertThatThrownBy(() -> importer.read("a.pdf", utf8("x")))
				.isInstanceOf(InvalidImportException.class)
				.hasMessageContaining("csv");
	}

	@Test
	void moreThanFiftyThousandRowsIsRejected() {
		StringBuilder sb = new StringBuilder();
		for (int i = 0; i < 50_001; i++) {
			sb.append("w").append(i).append('\n');
		}
		assertThatThrownBy(() -> importer.read("a.csv", utf8(sb.toString())))
				.isInstanceOf(InvalidImportException.class)
				.hasMessageContaining("50,000");
	}

	@Test
	void readsTheNotesOfAnAnkiDeckAsRows(@TempDir Path dir) throws Exception {
		byte[] apkg = deck(dir, "食べる\u001fto eat", "飲む\u001fto drink");
		ImportedRows rows = importer.read("deck.apkg", apkg);
		assertThat(rows.header()).isEmpty();
		assertThat(rows.rows()).containsExactly(
				new ImportedRow(1, List.of("食べる", "to eat")),
				new ImportedRow(2, List.of("飲む", "to drink")));
	}

	@Test
	void anApkgThatIsNotAZipIsRejected() {
		assertThatThrownBy(() -> importer.read("deck.apkg", utf8("not a zip")))
				.isInstanceOf(InvalidImportException.class);
	}

	@Test
	void anApkgWithoutACollectionIsRejected() throws Exception {
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		try (ZipOutputStream zip = new ZipOutputStream(out)) {
			zip.putNextEntry(new ZipEntry("media"));
			zip.write(utf8("{}"));
			zip.closeEntry();
		}
		assertThatThrownBy(() -> importer.read("deck.apkg", out.toByteArray()))
				.isInstanceOf(InvalidImportException.class);
	}

	/** Builds a small deck: a zip holding a SQLite collection with a notes table. */
	static byte[] deck(Path dir, String... flds) throws Exception {
		Path db = dir.resolve("collection.anki2");
		try (Connection c = DriverManager.getConnection("jdbc:sqlite:" + db); Statement s = c.createStatement()) {
			s.execute("create table notes (id integer primary key, flds text not null)");
			int id = 1;
			for (String f : flds) {
				try (var p = c.prepareStatement("insert into notes (id, flds) values (?, ?)")) {
					p.setInt(1, id++);
					p.setString(2, f);
					p.executeUpdate();
				}
			}
		}
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		try (ZipOutputStream zip = new ZipOutputStream(out)) {
			zip.putNextEntry(new ZipEntry("collection.anki2"));
			zip.write(Files.readAllBytes(db));
			zip.closeEntry();
		}
		return out.toByteArray();
	}
}
