package baddee.japanese_dictionary_services.parsing.services;

import static baddee.japanese_dictionary_services.parsing.WordClass.ADJ_I;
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
	private record Godan(WordClass wordClass, String dict, String a, String i, String e, String te, String ta) {
	}

	private static final Set<WordClass> FIRST = Set.of(UNSPECIFIED);
	private static final Set<WordClass> FIRST_OR_ADJ = Set.of(UNSPECIFIED, ADJ_I);
	private static final Set<WordClass> FIRST_OR_ICHIDAN = Set.of(UNSPECIFIED, ICHIDAN);

	private static final List<Godan> GODAN = List.of(
			new Godan(GODAN_U, "う", "わ", "い", "え", "って", "った"),
			new Godan(GODAN_K, "く", "か", "き", "け", "いて", "いた"),
			new Godan(GODAN_K_IKU, "く", "か", "き", "け", "って", "った"),
			new Godan(GODAN_G, "ぐ", "が", "ぎ", "げ", "いで", "いだ"),
			new Godan(GODAN_S, "す", "さ", "し", "せ", "して", "した"),
			new Godan(GODAN_T, "つ", "た", "ち", "て", "って", "った"),
			new Godan(GODAN_N, "ぬ", "な", "に", "ね", "んで", "んだ"),
			new Godan(GODAN_B, "ぶ", "ば", "び", "べ", "んで", "んだ"),
			new Godan(GODAN_M, "む", "ま", "み", "め", "んで", "んだ"),
			new Godan(GODAN_R, "る", "ら", "り", "れ", "って", "った"));

	static final List<Rule> RULES = build();

	private DeinflectionRules() {
	}

	private static List<Rule> build() {
		List<Rule> rules = new ArrayList<>();
		adjectiveForms(rules);
		ichidan(rules);
		for (Godan g : GODAN) {
			godan(rules, g);
		}
		return List.copyOf(rules);
	}

	/** Negative and past of an い-adjective: also what ない and たい forms are (食べたくなかった). */
	private static void adjectiveForms(List<Rule> rules) {
		add(rules, "かった", "い", "past", FIRST, ADJ_I);
		add(rules, "くない", "い", "negative", FIRST_OR_ADJ, ADJ_I);
	}

	private static void ichidan(List<Rule> rules) {
		add(rules, "ない", "る", "negative", FIRST_OR_ADJ, ICHIDAN);
		add(rules, "たい", "る", "tai", FIRST_OR_ADJ, ICHIDAN);
		add(rules, "て", "る", "te", FIRST, ICHIDAN);
		add(rules, "た", "る", "past", FIRST, ICHIDAN);
		polite(rules, "", "る", ICHIDAN);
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
		polite(rules, g.i(), g.dict(), c);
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
	private static void polite(List<Rule> rules, String stemEnding, String to, WordClass result) {
		rules.add(row(stemEnding + "ます", to, List.of("polite"), FIRST, result));
		rules.add(row(stemEnding + "ました", to, List.of("polite", "past"), FIRST, result));
		rules.add(row(stemEnding + "ません", to, List.of("polite", "negative"), FIRST, result));
		rules.add(row(stemEnding + "ませんでした", to, List.of("polite", "negative", "past"), FIRST, result));
	}

	private static void add(List<Rule> rules, String from, String to, String step, Set<WordClass> appliesTo,
			WordClass result) {
		rules.add(row(from, to, List.of(step), appliesTo, result));
	}

	private static Rule row(String from, String to, List<String> steps, Set<WordClass> appliesTo,
			WordClass result) {
		return new Rule(from, to, steps, appliesTo, result, 1);
	}

}
