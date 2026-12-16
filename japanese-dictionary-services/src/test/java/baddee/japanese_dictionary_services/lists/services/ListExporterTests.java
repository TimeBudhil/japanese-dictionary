package baddee.japanese_dictionary_services.lists.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.BDDMockito.given;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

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
import baddee.japanese_dictionary_services.sentences.SentenceWithSegments;
import baddee.japanese_dictionary_services.sentences.SentencesApi;
import baddee.japanese_dictionary_services.vocabulary.FuriganaForm;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;
import baddee.japanese_dictionary_services.vocabulary.VocabEntryDetail;
import baddee.japanese_dictionary_services.vocabulary.VocabSense;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** The export file's content (R18.2, D171), built over the other modules' public APIs (mocked here). */
class ListExporterTests {

	private final VocabularyApi vocabulary = Mockito.mock(VocabularyApi.class);
	private final KanjiApi kanji = Mockito.mock(KanjiApi.class);
	private final NamesApi names = Mockito.mock(NamesApi.class);
	private final SentencesApi sentences = Mockito.mock(SentencesApi.class);
	private final ListExporter exporter = new ListExporter(vocabulary, kanji, names, sentences);

	private static final VocabEntryDetail TABERU = new VocabEntryDetail(1358280L, true, List.of("食べる"),
			List.of("たべる"), List.of(new VocabSense(List.of("to eat", "to live on"), List.of("v1", "vt"), List.of())),
			List.of(new FuriganaForm("食べる", "たべる",
					List.of(new FuriganaSegment("食", "た"), new FuriganaSegment("べる", null)))));

	private String text(byte[] bytes) {
		return new String(bytes, StandardCharsets.UTF_8);
	}

	private ExportRequest request(ExportFormat format, List<ExportEntry> entries, Map<EntryType, List<String>> fields) {
		return new ExportRequest(format, entries, fields);
	}

	@Test
	void csvHasABomAHeaderRowJapaneseIntactAndOneColumnPerChosenField() {
		given(vocabulary.findAllByEntSeq(anyList())).willReturn(List.of(TABERU));
		byte[] file = exporter.export(request(ExportFormat.CSV, List.of(new ExportEntry(EntryType.VOCABULARY, "1358280")),
				Map.of(EntryType.VOCABULARY, List.of("word", "furigana", "meanings", "common"))));

		assertThat(file).startsWith(0xEF, 0xBB, 0xBF);
		assertThat(text(file)).isEqualTo("﻿type,id,word,furigana,meanings,common\r\n"
				+ "vocabulary,1358280,食べる,食[た]べる,to eat; to live on,true\r\n");
	}

	@Test
	void tsvUsesTabsAndMatchesTheCsvContent() {
		given(vocabulary.findAllByEntSeq(anyList())).willReturn(List.of(TABERU));
		byte[] file = exporter.export(request(ExportFormat.TSV, List.of(new ExportEntry(EntryType.VOCABULARY, "1358280")),
				Map.of(EntryType.VOCABULARY, List.of("word", "readings"))));

		assertThat(text(file)).isEqualTo("﻿type\tid\tword\treadings\r\nvocabulary\t1358280\t食べる\tたべる\r\n");
	}

	@Test
	void valuesWithTheDelimiterQuotesOrNewlinesAreQuoted() {
		given(sentences.findAllById(anyList())).willReturn(List.of(new SentenceDetail(7L, "「はい」、と言った。", "He said, \"yes\"\nand left.")));
		byte[] file = exporter.export(request(ExportFormat.CSV, List.of(new ExportEntry(EntryType.SENTENCE, "7")),
				Map.of(EntryType.SENTENCE, List.of("japanese", "english"))));

		assertThat(text(file)).isEqualTo("﻿type,id,japanese,english\r\n"
				+ "sentence,7,「はい」、と言った。,\"He said, \"\"yes\"\"\nand left.\"\r\n");
	}

	@Test
	void aMixedListKeepsTheEntryOrderAndSharesColumnsByFieldName() {
		given(vocabulary.findAllByEntSeq(anyList())).willReturn(List.of(TABERU));
		given(kanji.findAllByCharacter(anyCollection())).willReturn(List.of(new KanjiDetail("猫", "732b",
				List.of("ビョウ"), List.of("ねこ"), List.of(), List.of("cat"), 11, null, false, null, null, null,
				List.of(), List.of("M0,0"))));
		given(names.findAllByEntSeq(anyList())).willReturn(List.of(new NameDetail(5543705L, List.of("田中"),
				List.of("たなか"), List.of("family or surname"), List.of("Tanaka"))));
		given(sentences.findAllById(anyList())).willReturn(List.of(new SentenceDetail(170682L, "私は学生です。", "I am a student.")));

		byte[] file = exporter.export(request(ExportFormat.CSV, List.of(
				new ExportEntry(EntryType.KANJI, "猫"),
				new ExportEntry(EntryType.NAME, "5543705"),
				new ExportEntry(EntryType.VOCABULARY, "1358280"),
				new ExportEntry(EntryType.SENTENCE, "170682")),
				Map.of(EntryType.VOCABULARY, List.of("word", "meanings"),
						EntryType.KANJI, List.of("character", "on", "meanings", "strokes"),
						EntryType.NAME, List.of("writing", "translation"),
						EntryType.SENTENCE, List.of("japanese", "english"))));

		assertThat(text(file)).isEqualTo("﻿type,id,word,meanings,character,on,strokes,writing,translation,japanese,english\r\n"
				+ "kanji,猫,,cat,猫,ビョウ,11,,,,\r\n"
				+ "name,5543705,,,,,,田中,Tanaka,,\r\n"
				+ "vocabulary,1358280,食べる,to eat; to live on,,,,,,,\r\n"
				+ "sentence,170682,,,,,,,,私は学生です。,I am a student.\r\n");
	}

	@Test
	void anEntryTheServicesDoNotKnowKeepsItsRowWithEmptyFields() {
		given(vocabulary.findAllByEntSeq(anyList())).willReturn(List.of());
		byte[] file = exporter.export(request(ExportFormat.CSV, List.of(new ExportEntry(EntryType.VOCABULARY, "1")),
				Map.of(EntryType.VOCABULARY, List.of("word"))));

		assertThat(text(file)).isEqualTo("﻿type,id,word\r\nvocabulary,1,\r\n");
	}

	@Test
	void sentenceFuriganaComesFromTheSplitWords() {
		given(sentences.findAllById(anyList())).willReturn(List.of(new SentenceDetail(170682L, "学生です", "x")));
		given(sentences.findWithSegmentsById(170682L)).willReturn(Optional.of(new SentenceWithSegments(170682L,
				"学生です", "x", List.of(
						new SentenceSegment("学生", "学生", "ガクセイ", 1L, List.of(new FuriganaSegment("学生", "がくせい"))),
						new SentenceSegment("です", "です", "デス", null, List.of())))));
		byte[] file = exporter.export(request(ExportFormat.CSV, List.of(new ExportEntry(EntryType.SENTENCE, "170682")),
				Map.of(EntryType.SENTENCE, List.of("furigana"))));

		assertThat(text(file)).isEqualTo("﻿type,id,furigana\r\nsentence,170682,学生[がくせい]です\r\n");
	}

	@Test
	void anUnknownFieldIsRejected() {
		assertThatThrownBy(() -> exporter.export(request(ExportFormat.CSV,
				List.of(new ExportEntry(EntryType.VOCABULARY, "1")), Map.of(EntryType.VOCABULARY, List.of("word", "nope")))))
				.isInstanceOf(InvalidExportException.class).hasMessageContaining("nope");
	}

	@Test
	void aTypeWithEntriesButNoFieldsIsRejected() {
		assertThatThrownBy(() -> exporter.export(request(ExportFormat.CSV,
				List.of(new ExportEntry(EntryType.KANJI, "猫")), Map.of(EntryType.VOCABULARY, List.of("word")))))
				.isInstanceOf(InvalidExportException.class);
	}

	@Test
	void aNonNumericIdForANumericTypeIsRejected() {
		assertThatThrownBy(() -> exporter.export(request(ExportFormat.CSV,
				List.of(new ExportEntry(EntryType.NAME, "abc")), Map.of(EntryType.NAME, List.of("writing")))))
				.isInstanceOf(InvalidExportException.class);
	}
}
