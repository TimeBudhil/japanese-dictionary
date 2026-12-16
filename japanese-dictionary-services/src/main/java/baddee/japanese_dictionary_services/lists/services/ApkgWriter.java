package baddee.japanese_dictionary_services.lists.services;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Clock;
import java.util.HexFormat;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Writes an Anki deck package (R18.1): a zip holding {@code collection.anki2}, a SQLite file in
 * Anki's schema 11 with one two-field note type (Front, Back), one deck and one new card per note,
 * and an empty {@code media} map. Anki desktop reads this legacy layout and upgrades it on import.
 *
 * <p>The model and deck ids are fixed, so importing a second export updates the same deck, and a
 * note's guid comes from its entry, so re-importing the same entry updates its note.
 */
class ApkgWriter {

	/** One note: the entry it came from (for a stable guid), and the HTML of its two fields. */
	record Note(String entryKey, String front, String back) {
	}

	private static final long MODEL_ID = 1_700_000_000_001L;
	private static final long DECK_ID = 1_700_000_000_002L;
	private static final String DECK_NAME = "Japanese dictionary export";
	private static final char FIELD_SEPARATOR = '\u001f';

	private static final String SCHEMA = """
			create table col (id integer primary key, crt integer not null, mod integer not null, scm integer not null,
			  ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null,
			  models text not null, decks text not null, dconf text not null, tags text not null);
			create table notes (id integer primary key, guid text not null, mid integer not null, mod integer not null,
			  usn integer not null, tags text not null, flds text not null, sfld integer not null, csum integer not null,
			  flags integer not null, data text not null);
			create table cards (id integer primary key, nid integer not null, did integer not null, ord integer not null,
			  mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null,
			  ivl integer not null, factor integer not null, reps integer not null, lapses integer not null,
			  left integer not null, odue integer not null, odid integer not null, flags integer not null,
			  data text not null);
			create table revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null,
			  ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null,
			  type integer not null);
			create table graves (usn integer not null, oid integer not null, type integer not null);
			create index ix_notes_usn on notes (usn);
			create index ix_cards_usn on cards (usn);
			create index ix_revlog_usn on revlog (usn);
			create index ix_cards_nid on cards (nid);
			create index ix_cards_sched on cards (did, queue, due);
			create index ix_revlog_cid on revlog (cid);
			create index ix_notes_csum on notes (csum);
			""";

	private final Clock clock;

	ApkgWriter(Clock clock) {
		this.clock = clock;
	}

	byte[] write(List<Note> notes) {
		Path db = null;
		try {
			db = Files.createTempFile("collection", ".anki2");
			fill(db, notes);
			ByteArrayOutputStream out = new ByteArrayOutputStream();
			try (ZipOutputStream zip = new ZipOutputStream(out)) {
				zip.putNextEntry(new ZipEntry("collection.anki2"));
				zip.write(Files.readAllBytes(db));
				zip.closeEntry();
				zip.putNextEntry(new ZipEntry("media"));
				zip.write("{}".getBytes(StandardCharsets.UTF_8));
				zip.closeEntry();
			}
			return out.toByteArray();
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		} catch (SQLException e) {
			throw new IllegalStateException("Could not build the Anki collection", e);
		} finally {
			if (db != null) {
				try {
					Files.deleteIfExists(db);
				} catch (IOException ignored) {
					// a temp file the OS cleans up
				}
			}
		}
	}

	private void fill(Path db, List<Note> notes) throws SQLException {
		long nowMs = clock.millis();
		long nowSec = nowMs / 1000;
		try (Connection c = DriverManager.getConnection("jdbc:sqlite:" + db)) {
			c.setAutoCommit(false);
			try (Statement st = c.createStatement()) {
				for (String ddl : SCHEMA.split(";\\s*\\n")) {
					st.execute(ddl);
				}
			}
			try (PreparedStatement ps = c.prepareStatement(
					"insert into col values (1, ?, ?, ?, 11, 0, 0, 0, ?, ?, ?, ?, '{}')")) {
				ps.setLong(1, nowSec);
				ps.setLong(2, nowMs);
				ps.setLong(3, nowMs);
				ps.setString(4, conf());
				ps.setString(5, models(nowSec));
				ps.setString(6, decks(nowSec));
				ps.setString(7, dconf());
				ps.executeUpdate();
			}
			try (PreparedStatement note = c.prepareStatement(
					"insert into notes values (?, ?, ?, ?, -1, ' ', ?, ?, ?, 0, '')");
					PreparedStatement card = c.prepareStatement(
							"insert into cards values (?, ?, ?, 0, ?, -1, 0, 0, ?, 0, 0, 0, 0, 0, 0, 0, 0, '')")) {
				for (int i = 0; i < notes.size(); i++) {
					Note n = notes.get(i);
					long id = nowMs + i;
					String sortField = stripHtml(n.front());
					note.setLong(1, id);
					note.setString(2, guid(n.entryKey()));
					note.setLong(3, MODEL_ID);
					note.setLong(4, nowSec);
					note.setString(5, n.front() + FIELD_SEPARATOR + n.back());
					note.setString(6, sortField);
					note.setLong(7, checksum(sortField));
					note.executeUpdate();
					card.setLong(1, id);
					card.setLong(2, id);
					card.setLong(3, DECK_ID);
					card.setLong(4, nowSec);
					card.setLong(5, i + 1);
					card.executeUpdate();
				}
			}
			c.commit();
		}
	}

	private static String conf() {
		return """
				{"activeDecks":[1],"curDeck":1,"newSpread":0,"collapseTime":1200,"timeLim":0,"estTimes":true,\
				"dueCounts":true,"curModel":null,"nextPos":1,"sortType":"noteFld","sortBackwards":false,\
				"addToCur":true}""";
	}

	private static String models(long nowSec) {
		return """
				{"%d":{"id":%d,"name":"Japanese dictionary entry","type":0,"mod":%d,"usn":-1,"sortf":0,"did":%d,\
				"tmpls":[{"name":"Card 1","ord":0,"qfmt":"{{Front}}","afmt":"{{FrontSide}}<hr id=answer>{{Back}}",\
				"bqfmt":"","bafmt":"","did":null,"bfont":"","bsize":0}],\
				"flds":[{"name":"Front","ord":0,"sticky":false,"rtl":false,"font":"Arial","size":20,"media":[]},\
				{"name":"Back","ord":1,"sticky":false,"rtl":false,"font":"Arial","size":20,"media":[]}],\
				"css":".card { font-family: Arial; font-size: 20px; text-align: center; color: black; background-color: white; }\
				 .card svg { width: 8em; height: 8em; }",\
				"latexPre":"\\\\documentclass[12pt]{article}\\n\\\\special{papersize=3in,5in}\\n\\\\usepackage{amssymb,amsmath}\\n\\\\pagestyle{empty}\\n\\\\setlength{\\\\parindent}{0in}\\n\\\\begin{document}\\n",\
				"latexPost":"\\\\end{document}","latexsvg":false,"req":[[0,"any",[0]]],"tags":[],"vers":[]}}"""
				.formatted(MODEL_ID, MODEL_ID, nowSec, DECK_ID);
	}

	private static String decks(long nowSec) {
		return """
				{"1":%s,"%d":%s}""".formatted(deck(1, "Default", nowSec), DECK_ID, deck(DECK_ID, DECK_NAME, nowSec));
	}

	private static String deck(long id, String name, long nowSec) {
		return """
				{"id":%d,"mod":%d,"name":"%s","usn":-1,"lrnToday":[0,0],"revToday":[0,0],"newToday":[0,0],\
				"timeToday":[0,0],"collapsed":false,"browserCollapsed":false,"desc":"","dyn":0,"conf":1,\
				"extendNew":0,"extendRev":0}""".formatted(id, nowSec, name);
	}

	private static String dconf() {
		return """
				{"1":{"id":1,"mod":0,"name":"Default","usn":0,"maxTaken":60,"autoplay":true,"timer":0,"replayq":true,\
				"new":{"bury":false,"delays":[1,10],"initialFactor":2500,"ints":[1,4,0],"order":1,"perDay":20},\
				"rev":{"bury":false,"ease4":1.3,"ivlFct":1,"maxIvl":36500,"perDay":200,"hardFactor":1.2},\
				"lapse":{"delays":[10],"leechAction":1,"leechFails":8,"minInt":1,"mult":0}}}""";
	}

	/** Anki's note guid is any unique text; this one is stable for an entry, so a re-import updates its note. */
	private static String guid(String entryKey) {
		return HexFormat.of().formatHex(sha1(entryKey)).substring(0, 10);
	}

	/** Anki's duplicate check: the first 8 hex digits of the sha1 of the sort field, as a number. */
	private static long checksum(String sortField) {
		return Long.parseLong(HexFormat.of().formatHex(sha1(sortField)).substring(0, 8), 16);
	}

	private static byte[] sha1(String text) {
		try {
			return MessageDigest.getInstance("SHA-1").digest(text.getBytes(StandardCharsets.UTF_8));
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}

	private static String stripHtml(String html) {
		return html.replaceAll("<[^>]*>", " ").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").trim();
	}
}
