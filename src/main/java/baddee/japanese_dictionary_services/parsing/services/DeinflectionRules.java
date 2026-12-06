package baddee.japanese_dictionary_services.parsing.services;

import static baddee.japanese_dictionary_services.parsing.WordClass.ADJ_I;
import static baddee.japanese_dictionary_services.parsing.WordClass.ADJ_NA;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_B;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_G;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_K;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_K_IKU;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_M;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_N;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_R;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_S;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_T;
import static baddee.japanese_dictionary_services.parsing.WordClass.GODAN_U;
import static baddee.japanese_dictionary_services.parsing.WordClass.ICHIDAN;
import static baddee.japanese_dictionary_services.parsing.WordClass.UNSPECIFIED;
import static baddee.japanese_dictionary_services.parsing.WordClass.VK;
import static baddee.japanese_dictionary_services.parsing.WordClass.VS_I;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import baddee.japanese_dictionary_services.parsing.WordClass;

/**
 * Our own deinflection rule table (D105, D110). Each rule undoes one inflection: it replaces an ending
 * with an earlier one, names the step(s) it undoes and states the word class the result assumes.
 *
 * <p>
 * To extend the table, add rows to {@link #build()} or a helper it calls. A rule applies to a word
 * whose current assumed class is in {@code appliesTo}; {@link WordClass#UNSPECIFIED} is the untouched
 * input, so a rule that lists it may fire first. A derived form that inflects like another class (a
 * potential is an ichidan verb, a negative or たい form is an い-adjective) is given that class as
 * {@code result}, and the rules for that class then continue the chain.
 */
final class DeinflectionRules {

	/**
	 * @param from the ending to remove
	 * @param to the ending to put in its place
	 * @param steps names of the undone steps, in the order they appear in the word
	 * @param appliesTo the current classes the rule may fire on
	 * @param result the class the word is assumed to have afterwards
	 * @param minStem how many characters must remain before {@code from}
	 */
	record Rule(String from, String to, List<String> steps, Set<WordClass> appliesTo, WordClass result,
			int minStem) {
	}

	/** A godan verb class with the endings its forms use. */
	private record Godan(WordClass wordClass, String dict, String a, String i, String e, String o, String te,
			String ta) {
	}

	/**
	 * An irregular verb (する, 来る in kanji or kana) as the literal word-starts its forms use, since
	 * their stems don't follow a column pattern.
	 *
	 * @param negStem stem before ない; also before なかった
	 * @param renStem stem before ます, て, た, たい, たら, ている and てる
	 * @param potential the potential form, given in full
	 * @param passive the passive form, given in full
	 * @param causative the causative form, given in full
	 * @param causativePassive the causative-passive form, given in full
	 * @param volitional the volitional form, given in full
	 * @param imperatives imperative forms, given in full
	 * @param ba the ば conditional, given in full
	 */
	private record Irregular(WordClass wordClass, String dict, String negStem, String renStem, String potential,
			String passive, String causative, String causativePassive, String volitional, List<String> imperatives,
			String ba) {
	}

	private static final Set<WordClass> FIRST = Set.of(UNSPECIFIED);
	private static final Set<WordClass> FIRST_OR_ADJ = Set.of(UNSPECIFIED, ADJ_I);
	private static final Set<WordClass> FIRST_OR_ICHIDAN = Set.of(UNSPECIFIED, ICHIDAN);

	private static final List<Irregular> IRREGULAR = List.of(
			new Irregular(VS_I, "する", "し", "し", "できる", "される", "させる", "させられる", "しよう",
					List.of("しろ", "せよ"), "すれば"),
			new Irregular(VK, "来る", "来", "来", "来られる", "来られる", "来させる", "来させられる", "来よう",
					List.of("来い"), "来れば"),
			new Irregular(VK, "くる", "こ", "き", "こられる", "こられる", "こさせる", "こさせられる", "こよう",
					List.of("こい"), "くれば"));

	private static final List<Godan> GODAN = List.of(
			new Godan(GODAN_U, "う", "わ", "い", "え", "お", "って", "った"),
			new Godan(GODAN_K, "く", "か", "き", "け", "こ", "いて", "いた"),
			new Godan(GODAN_K_IKU, "く", "か", "き", "け", "こ", "って", "った"),
			new Godan(GODAN_G, "ぐ", "が", "ぎ", "げ", "ご", "いで", "いだ"),
			new Godan(GODAN_S, "す", "さ", "し", "せ", "そ", "して", "した"),
			new Godan(GODAN_T, "つ", "た", "ち", "て", "と", "って", "った"),
			new Godan(GODAN_N, "ぬ", "な", "に", "ね", "の", "んで", "んだ"),
			new Godan(GODAN_B, "ぶ", "ば", "び", "べ", "ぼ", "んで", "んだ"),
			new Godan(GODAN_M, "む", "ま", "み", "め", "も", "んで", "んだ"),
			new Godan(GODAN_R, "る", "ら", "り", "れ", "ろ", "って", "った"));

	static final List<Rule> RULES = build();

	private DeinflectionRules() {
	}

	private static List<Rule> build() {
		List<Rule> rules = new ArrayList<>();
		adjectiveForms(rules);
		naAdjectiveForms(rules);
		ichidan(rules);
		for (Irregular v : IRREGULAR) {
			irregular(rules, v);
		}
		for (Godan g : GODAN) {
			godan(rules, g);
		}
		return List.copyOf(rules);
	}

	/** Negative and past of an い-adjective: also what ない and たい forms are (食べたくなかった). */
	private static void adjectiveForms(List<Rule> rules) {
		add(rules, "かった", "い", "past", FIRST, ADJ_I);
		add(rules, "くない", "い", "negative", FIRST_OR_ADJ, ADJ_I);
		add(rules, "くて", "い", "te", FIRST, ADJ_I);
		add(rules, "ければ", "い", "conditional-ba", FIRST, ADJ_I);
		add(rules, "かったら", "い", "conditional-tara", FIRST, ADJ_I);
	}

	/** な-adjectives: the stem is the word before だ, じゃ or で, so the stem must be at least a character. */
	private static void naAdjectiveForms(List<Rule> rules) {
		add(rules, "だった", "", "past", FIRST, ADJ_NA);
		add(rules, "じゃない", "", "negative", FIRST, ADJ_NA);
		add(rules, "ではない", "", "negative", FIRST, ADJ_NA);
		rules.add(row("じゃなかった", "", List.of("negative", "past"), FIRST, ADJ_NA));
		rules.add(row("ではなかった", "", List.of("negative", "past"), FIRST, ADJ_NA));
		add(rules, "で", "", "te", FIRST, ADJ_NA);
		add(rules, "だったら", "", "conditional-tara", FIRST, ADJ_NA);
	}

	/** Volitional, imperative, ば, たら and ている/てる: the same steps for every verb class. */
	private static void commonForms(List<Rule> rules, String volitional, List<String> imperatives, String ba,
			String tara, String progressive, String progressiveShort, String to, WordClass c, int minStem) {
		add(rules, volitional, to, "volitional", FIRST, c, minStem);
		for (String imperative : imperatives) {
			add(rules, imperative, to, "imperative", FIRST, c, minStem);
		}
		add(rules, ba, to, "conditional-ba", FIRST, c, minStem);
		add(rules, tara, to, "conditional-tara", FIRST, c, minStem);
		// いる is an ichidan verb, so the chain continues from ichidan (食べていない: negative, then this).
		add(rules, progressive, to, "progressive", FIRST_OR_ICHIDAN, c, minStem);
		add(rules, progressiveShort, to, "progressive", FIRST_OR_ICHIDAN, c, minStem);
	}

	private static void irregular(List<Rule> rules, Irregular v) {
		WordClass c = v.wordClass();
		String to = v.dict();
		add(rules, v.negStem() + "ない", to, "negative", FIRST_OR_ADJ, c, 0);
		add(rules, v.renStem() + "たい", to, "tai", FIRST_OR_ADJ, c, 0);
		add(rules, v.renStem() + "て", to, "te", FIRST, c, 0);
		add(rules, v.renStem() + "た", to, "past", FIRST, c, 0);
		polite(rules, v.renStem(), to, c, 0);
		add(rules, v.potential(), to, "potential", FIRST_OR_ICHIDAN, c, 0);
		add(rules, v.passive(), to, "passive", FIRST_OR_ICHIDAN, c, 0);
		add(rules, v.causative(), to, "causative", FIRST_OR_ICHIDAN, c, 0);
		add(rules, v.causativePassive(), to, "causative-passive", FIRST_OR_ICHIDAN, c, 0);
		commonForms(rules, v.volitional(), v.imperatives(), v.ba(), v.renStem() + "たら", v.renStem() + "ている",
				v.renStem() + "てる", to, c, 0);
	}

	private static void ichidan(List<Rule> rules) {
		add(rules, "ない", "る", "negative", FIRST_OR_ADJ, ICHIDAN);
		add(rules, "たい", "る", "tai", FIRST_OR_ADJ, ICHIDAN);
		add(rules, "て", "る", "te", FIRST, ICHIDAN);
		add(rules, "た", "る", "past", FIRST, ICHIDAN);
		polite(rules, "", "る", ICHIDAN, 1);
		commonForms(rules, "よう", List.of("ろ", "よ"), "れば", "たら", "ている", "てる", "る", ICHIDAN, 1);
		add(rules, "られる", "る", "potential", FIRST_OR_ICHIDAN, ICHIDAN);
		add(rules, "られる", "る", "passive", FIRST_OR_ICHIDAN, ICHIDAN);
		add(rules, "させる", "る", "causative", FIRST_OR_ICHIDAN, ICHIDAN);
		add(rules, "させられる", "る", "causative-passive", FIRST_OR_ICHIDAN, ICHIDAN);
	}

	private static void godan(List<Rule> rules, Godan g) {
		WordClass c = g.wordClass();
		add(rules, g.a() + "ない", g.dict(), "negative", FIRST_OR_ADJ, c);
		add(rules, g.i() + "たい", g.dict(), "tai", FIRST_OR_ADJ, c);
		add(rules, g.te(), g.dict(), "te", FIRST, c);
		add(rules, g.ta(), g.dict(), "past", FIRST, c);
		polite(rules, g.i(), g.dict(), c, 1);
		commonForms(rules, g.o() + "う", List.of(g.e()), g.e() + "ば", g.ta() + "ら", g.te() + "いる",
				g.te() + "る", g.dict(), c, 1);
		// Derived forms below are ichidan verbs, so the chain continues with ichidan rules.
		add(rules, g.e() + "る", g.dict(), "potential", FIRST_OR_ICHIDAN, c);
		add(rules, g.a() + "れる", g.dict(), "passive", FIRST_OR_ICHIDAN, c);
		add(rules, g.a() + "せる", g.dict(), "causative", FIRST_OR_ICHIDAN, c);
		add(rules, g.a() + "せられる", g.dict(), "causative-passive", FIRST_OR_ICHIDAN, c);
		if (c != GODAN_S) {
			add(rules, g.a() + "される", g.dict(), "causative-passive", FIRST_OR_ICHIDAN, c);
		}
	}

	/** ます, ました, ません and ませんでした each undo several steps in one row. */
	private static void polite(List<Rule> rules, String stemEnding, String to, WordClass result, int minStem) {
		rules.add(row(stemEnding + "ます", to, List.of("polite"), FIRST, result, minStem));
		rules.add(row(stemEnding + "ました", to, List.of("polite", "past"), FIRST, result, minStem));
		rules.add(row(stemEnding + "ません", to, List.of("polite", "negative"), FIRST, result, minStem));
		rules.add(row(stemEnding + "ませんでした", to, List.of("polite", "negative", "past"), FIRST, result,
				minStem));
	}

	private static void add(List<Rule> rules, String from, String to, String step, Set<WordClass> appliesTo,
			WordClass result) {
		add(rules, from, to, step, appliesTo, result, 1);
	}

	private static void add(List<Rule> rules, String from, String to, String step, Set<WordClass> appliesTo,
			WordClass result, int minStem) {
		rules.add(row(from, to, List.of(step), appliesTo, result, minStem));
	}

	private static Rule row(String from, String to, List<String> steps, Set<WordClass> appliesTo,
			WordClass result) {
		return row(from, to, steps, appliesTo, result, 1);
	}

	private static Rule row(String from, String to, List<String> steps, Set<WordClass> appliesTo,
			WordClass result, int minStem) {
		return new Rule(from, to, steps, appliesTo, result, minStem);
	}

}
