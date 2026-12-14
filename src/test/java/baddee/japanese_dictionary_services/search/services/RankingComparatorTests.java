package baddee.japanese_dictionary_services.search.services;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

import org.junit.jupiter.api.Test;

import baddee.japanese_dictionary_services.search.models.Candidate;
import baddee.japanese_dictionary_services.search.models.CandidateType;
import baddee.japanese_dictionary_services.search.models.InputKind;
import baddee.japanese_dictionary_services.search.models.MatchTier;

/** R7.3: the ranking comparator on hand-built candidate lists; no Spring context (D17, D121). */
class RankingComparatorTests {

	private static Candidate vocab(String id, MatchTier tier, boolean common, Integer rank) {
		return new Candidate(CandidateType.VOCABULARY, id, tier, common, rank);
	}

	private static Candidate kanji(String id, MatchTier tier, boolean common, Integer rank) {
		return new Candidate(CandidateType.KANJI, id, tier, common, rank);
	}

	private static Candidate name(String id, MatchTier tier, boolean common, Integer rank) {
		return new Candidate(CandidateType.NAMES, id, tier, common, rank);
	}

	private static List<String> ids(List<Candidate> sorted) {
		return sorted.stream().map(Candidate::id).toList();
	}

	private static List<Candidate> sort(RankingComparator comparator, List<Candidate> input) {
		List<Candidate> copy = new ArrayList<>(input);
		copy.sort(comparator);
		return copy;
	}

	private final RankingComparator english = new RankingComparator(InputKind.ENGLISH, "cat");
	private final RankingComparator japanese = new RankingComparator(InputKind.JAPANESE, "ねこ");

	@Test
	void tierOrderIsExactThenDeinflectedThenPrefixThenPartial() {
		List<Candidate> input = List.of(
				vocab("partial", MatchTier.PARTIAL, true, 1),
				vocab("prefix", MatchTier.PREFIX, true, 1),
				vocab("deinflected", MatchTier.DEINFLECTED, true, 1),
				vocab("exact", MatchTier.EXACT, false, null));
		assertThat(ids(sort(english, input))).containsExactly("exact", "deinflected", "prefix", "partial");
	}

	@Test
	void withinOneTierCommonBeatsNotCommon() {
		List<Candidate> input = List.of(
				vocab("rare", MatchTier.PREFIX, false, 5),
				vocab("common", MatchTier.PREFIX, true, 900));
		assertThat(ids(sort(english, input))).containsExactly("common", "rare");
	}

	@Test
	void withinOneTierAndCommonnessLowerRankComesFirstAndMissingRankLast() {
		List<Candidate> input = List.of(
				vocab("none", MatchTier.EXACT, true, null),
				vocab("r500", MatchTier.EXACT, true, 500),
				vocab("r10", MatchTier.EXACT, true, 10));
		assertThat(ids(sort(english, input))).containsExactly("r10", "r500", "none");
	}

	@Test
	void kanjiWithFrequencyRankCountsAsCommon() {
		List<Candidate> input = List.of(
				kanji("unranked", MatchTier.EXACT, false, null),
				kanji("ranked", MatchTier.EXACT, true, 2000));
		assertThat(ids(sort(english, input))).containsExactly("ranked", "unranked");
	}

	@Test
	void englishInputOrdersVocabularyThenKanjiThenNames() {
		List<Candidate> input = List.of(
				name("n", MatchTier.EXACT, true, 1),
				kanji("k", MatchTier.EXACT, true, 1),
				vocab("v", MatchTier.EXACT, true, 1));
		assertThat(ids(sort(english, input))).containsExactly("v", "k", "n");
	}

	@Test
	void japaneseInputOrdersVocabularyThenKanjiThenNames() {
		List<Candidate> input = List.of(
				name("n", MatchTier.EXACT, true, 1),
				kanji("k", MatchTier.EXACT, true, 1),
				vocab("v", MatchTier.EXACT, true, 1));
		assertThat(ids(sort(japanese, input))).containsExactly("v", "k", "n");
	}

	@Test
	void japaneseSingleKanjiQueryOrdersKanjiThenVocabularyThenNames() {
		RankingComparator single = new RankingComparator(InputKind.JAPANESE, "猫");
		List<Candidate> input = List.of(
				name("n", MatchTier.EXACT, true, 1),
				vocab("v", MatchTier.EXACT, true, 1),
				kanji("k", MatchTier.EXACT, true, 1));
		assertThat(ids(sort(single, input))).containsExactly("k", "v", "n");
	}

	@Test
	void singleKanaOrMultiKanjiQueryKeepsVocabularyFirst() {
		List<Candidate> input = List.of(
				kanji("k", MatchTier.EXACT, true, 1),
				vocab("v", MatchTier.EXACT, true, 1));
		assertThat(ids(sort(new RankingComparator(InputKind.JAPANESE, "ね"), input))).containsExactly("v", "k");
		assertThat(ids(sort(new RankingComparator(InputKind.JAPANESE, "日本"), input))).containsExactly("v", "k");
	}

	@Test
	void singleKanjiRuleDoesNotApplyToEnglishInput() {
		RankingComparator forced = new RankingComparator(InputKind.ENGLISH, "猫");
		List<Candidate> input = List.of(
				kanji("k", MatchTier.EXACT, true, 1),
				vocab("v", MatchTier.EXACT, true, 1));
		assertThat(ids(sort(forced, input))).containsExactly("v", "k");
	}

	@Test
	void commonnessOutranksTypeAndTierOutranksCommonness() {
		List<Candidate> input = List.of(
				vocab("rareVocab", MatchTier.EXACT, false, null),
				kanji("commonKanji", MatchTier.EXACT, true, 3),
				name("commonPrefixName", MatchTier.PREFIX, true, 1));
		assertThat(ids(sort(english, input))).containsExactly("commonKanji", "rareVocab", "commonPrefixName");
	}

	@Test
	void fullTiesBreakOnTypeThenIdSoOrderIsTotal() {
		List<Candidate> input = List.of(
				vocab("b", MatchTier.EXACT, false, null),
				vocab("a", MatchTier.EXACT, false, null));
		assertThat(ids(sort(english, input))).containsExactly("a", "b");
	}

	@Test
	void anyStartingOrderGivesTheSameResult() {
		List<Candidate> input = List.of(
				vocab("v1", MatchTier.EXACT, true, 10),
				vocab("v2", MatchTier.EXACT, true, 10),
				kanji("k1", MatchTier.EXACT, true, 10),
				name("n1", MatchTier.EXACT, true, 10),
				vocab("v3", MatchTier.PREFIX, false, null),
				vocab("v4", MatchTier.PREFIX, false, null),
				kanji("k2", MatchTier.PARTIAL, false, null),
				vocab("v5", MatchTier.DEINFLECTED, true, null));
		List<String> expected = ids(sort(english, input));
		Random random = new Random(42);
		for (int i = 0; i < 50; i++) {
			List<Candidate> shuffled = new ArrayList<>(input);
			Collections.shuffle(shuffled, random);
			assertThat(ids(sort(english, shuffled))).isEqualTo(expected);
		}
	}
}
