package baddee.japanese_dictionary_services.lists.services;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.lists.ListSummary;
import baddee.japanese_dictionary_services.lists.ListsApi;
import baddee.japanese_dictionary_services.vocabulary.UnknownTagException;
import baddee.japanese_dictionary_services.vocabulary.VocabularyApi;

/** Implements {@link ListsApi}. Word lists are built through {@link VocabularyApi} only (D10). */
@Service
public class ListsService implements ListsApi {

	private static final List<ListDefinition> DEFINITIONS = List.of(
			ListDefinition.commonWords(),
			ListDefinition.tagged("pos-noun", "Nouns", "n"),
			ListDefinition.tagged("pos-verb-ichidan", "Ichidan verbs", "v1"),
			ListDefinition.tagged("pos-adjective-i", "I-adjectives", "adj-i"),
			ListDefinition.tagged("pos-adjective-na", "Na-adjectives", "adj-na"),
			ListDefinition.tagged("pos-adverb", "Adverbs", "adv"),
			ListDefinition.tagged("expressions", "Expressions", "exp"),
			ListDefinition.tagged("slang", "Slang", "sl"));

	private final VocabularyApi vocabulary;

	public ListsService(VocabularyApi vocabulary) {
		this.vocabulary = vocabulary;
	}

	@Override
	public List<ListSummary> catalogue() {
		return DEFINITIONS.stream().map(ListDefinition::summary).toList();
	}

	@Override
	public Optional<Page<?>> findPage(String slug, Pageable pageable) {
		return DEFINITIONS.stream()
				.filter(d -> d.slug().equals(slug))
				.findFirst()
				.map(d -> wordPage(d, pageable));
	}

	private Page<?> wordPage(ListDefinition definition, Pageable pageable) {
		if (definition.tags().isEmpty()) {
			return vocabulary.findCommonCandidates(pageable);
		}
		try {
			return vocabulary.findCandidates("", definition.tags(), pageable);
		}
		catch (UnknownTagException e) {
			// The code is not in the loaded data (for example no entry is an expression): an empty list.
			return Page.empty(pageable);
		}
	}
}
