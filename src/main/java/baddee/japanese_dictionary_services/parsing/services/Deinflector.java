package baddee.japanese_dictionary_services.parsing.services;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import baddee.japanese_dictionary_services.parsing.Deinflection;
import baddee.japanese_dictionary_services.parsing.WordClass;
import baddee.japanese_dictionary_services.parsing.services.DeinflectionRules.Rule;

/** Applies {@link DeinflectionRules} repeatedly (R6.2, D119). */
final class Deinflector {

	static final int MAX_STEPS = 5;

	private Deinflector() {
	}

	static List<Deinflection> deinflect(String word) {
		List<Deinflection> found = new ArrayList<>();
		Set<Deinflection> seen = new HashSet<>();
		Deinflection start = new Deinflection(word, List.of(), WordClass.UNSPECIFIED);
		found.add(start);
		seen.add(start);
		// found doubles as the work queue; growing while iterating by index is intended.
		for (int i = 0; i < found.size(); i++) {
			Deinflection current = found.get(i);
			for (Rule rule : DeinflectionRules.RULES) {
				Deinflection next = apply(rule, current);
				if (next != null && seen.add(next)) {
					found.add(next);
				}
			}
		}
		// Stable sort keeps rule order among equally long chains.
		found.sort(Comparator.comparingInt(d -> d.chain().size()));
		return found;
	}

	private static Deinflection apply(Rule rule, Deinflection current) {
		String form = current.dictionaryForm();
		if (!rule.appliesTo().contains(current.wordClass()) || !form.endsWith(rule.from())
				|| form.length() - rule.from().length() < rule.minStem()
				|| current.chain().size() + rule.steps().size() > MAX_STEPS) {
			return null;
		}
		// Rules undo the outermost inflection first, so steps are prepended to read in word order.
		List<String> chain = new ArrayList<>(rule.steps());
		chain.addAll(current.chain());
		String stem = form.substring(0, form.length() - rule.from().length());
		return new Deinflection(stem + rule.to(), List.copyOf(chain), rule.result());
	}

}
