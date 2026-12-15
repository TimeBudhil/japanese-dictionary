package baddee.japanese_dictionary_services.search.models;

/** How closely a candidate matched the query; declaration order is rank order, best first (R7.3, D17). */
public enum MatchTier {
	EXACT, DEINFLECTED, PREFIX, PARTIAL
}
