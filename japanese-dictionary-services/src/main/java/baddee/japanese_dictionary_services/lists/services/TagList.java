package baddee.japanese_dictionary_services.lists.services;

import baddee.japanese_dictionary_services.lists.ListKind;
import baddee.japanese_dictionary_services.lists.ListSummary;

/**
 * A word list of one JMdict {@code <field>} (subject) or {@code <dial>} (dialect) code (R8.3).
 *
 * @param dialect true for a {@code <dial>} code, false for a {@code <field>} code
 */
record TagList(String slug, String title, boolean dialect, String code) {

	ListSummary summary() {
		return new ListSummary(slug, title, ListKind.WORDS);
	}
}
