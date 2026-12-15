package baddee.japanese_dictionary_services.sentences.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.Immutable;

/**
 * Read-only copy of the updater's {@code example_sentence} row (D2, D3). The raw
 * {@code index_words} column is deliberately not mapped (D98).
 */
@Entity
@Immutable
@Table(name = "example_sentence")
public class ExampleSentence {

	@Id
	@Column(name = "id")
	private Long id;

	@Column(name = "japanese")
	private String japanese;

	@Column(name = "english")
	private String english;

	protected ExampleSentence() {
	}

	public Long getId() {
		return id;
	}

	public String getJapanese() {
		return japanese;
	}

	public String getEnglish() {
		return english;
	}
}
