package baddee.japanese_dictionary_services.parsing.services;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;

import org.apache.lucene.analysis.Analyzer;
import org.apache.lucene.analysis.TokenStream;
import org.apache.lucene.analysis.Tokenizer;
import org.apache.lucene.analysis.ja.JapaneseTokenizer;
import org.apache.lucene.analysis.ja.tokenattributes.BaseFormAttribute;
import org.apache.lucene.analysis.ja.tokenattributes.PartOfSpeechAttribute;
import org.apache.lucene.analysis.ja.tokenattributes.ReadingAttribute;
import org.apache.lucene.analysis.tokenattributes.CharTermAttribute;

import baddee.japanese_dictionary_services.parsing.Word;

/**
 * Splits a sentence into words with Kuromoji's bundled IPADIC and merges auxiliaries and て/で
 * endings into the verb or adjective before them (D118). The analyzer is built once; Lucene
 * keeps one tokenizer per thread, so {@link #split} is thread-safe.
 */
final class SentenceSplitter {

	private static final String VERB = "動詞";
	private static final String ADJECTIVE = "形容詞";
	private static final String AUXILIARY = "助動詞";
	private static final String PARTICLE = "助詞";
	private static final String CONJUNCTIVE = "接続助詞";
	private static final String SYMBOL = "記号";

	private final Analyzer analyzer = new Analyzer() {
		@Override
		protected TokenStreamComponents createComponents(String fieldName) {
			Tokenizer tokenizer = new JapaneseTokenizer(null, false, JapaneseTokenizer.Mode.NORMAL);
			return new TokenStreamComponents(tokenizer);
		}
	};

	List<Word> split(String sentence) {
		if (sentence == null || sentence.isBlank()) {
			return List.of();
		}
		List<Word> words = new ArrayList<>();
		Builder open = null;
		try (TokenStream stream = analyzer.tokenStream("", sentence)) {
			CharTermAttribute term = stream.addAttribute(CharTermAttribute.class);
			BaseFormAttribute baseForm = stream.addAttribute(BaseFormAttribute.class);
			ReadingAttribute reading = stream.addAttribute(ReadingAttribute.class);
			PartOfSpeechAttribute pos = stream.addAttribute(PartOfSpeechAttribute.class);
			stream.reset();
			while (stream.incrementToken()) {
				String surface = term.toString();
				String partOfSpeech = pos.getPartOfSpeech();
				String tag = partOfSpeech == null ? "" : partOfSpeech;
				if (tag.startsWith(SYMBOL) || surface.isBlank()) {
					open = flush(words, open);
					continue;
				}
				String read = reading.getReading() == null ? surface : reading.getReading();
				if (open != null && open.head && isTail(tag, surface)) {
					open.append(surface, read);
					continue;
				}
				open = flush(words, open);
				String base = baseForm.getBaseForm() == null ? surface : baseForm.getBaseForm();
				boolean head = tag.startsWith(VERB) || tag.startsWith(ADJECTIVE);
				open = new Builder(surface, base, read, head);
			}
			stream.end();
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		flush(words, open);
		return List.copyOf(words);
	}

	private static boolean isTail(String tag, String surface) {
		// IPADIC tags られ, させ, たい-stems and the like as 動詞-接尾 or 形容詞-接尾.
		return tag.startsWith(AUXILIARY) || tag.startsWith(VERB + "-接尾") || tag.startsWith(ADJECTIVE + "-接尾")
				|| (tag.startsWith(PARTICLE + "-" + CONJUNCTIVE) && (surface.equals("て") || surface.equals("で")));
	}

	private static Builder flush(List<Word> words, Builder open) {
		if (open != null) {
			words.add(open.build());
		}
		return null;
	}

	private static final class Builder {
		private final StringBuilder surface;
		private final String dictionaryForm;
		private final StringBuilder reading;
		private final boolean head;

		Builder(String surface, String dictionaryForm, String reading, boolean head) {
			this.surface = new StringBuilder(surface);
			this.dictionaryForm = dictionaryForm;
			this.reading = new StringBuilder(reading);
			this.head = head;
		}

		void append(String s, String r) {
			surface.append(s);
			reading.append(r);
		}

		Word build() {
			return new Word(surface.toString(), dictionaryForm, reading.toString());
		}
	}

}
