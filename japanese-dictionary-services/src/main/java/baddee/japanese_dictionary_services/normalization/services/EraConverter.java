package baddee.japanese_dictionary_services.normalization.services;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import baddee.japanese_dictionary_services.normalization.EraYear;

/** Converts era years to Gregorian years and back using {@link EraTable} (R5.2). */
final class EraConverter {

	private static final Pattern ERA_YEAR = Pattern.compile("(\\p{IsHan}+?)(元|[0-9０-９〇一二三四五六七八九十百千]+)年");

	private EraConverter() {
	}

	static Optional<Integer> toGregorian(String text) {
		if (text == null) {
			return Optional.empty();
		}
		Matcher m = ERA_YEAR.matcher(text.strip());
		if (!m.matches()) {
			return Optional.empty();
		}
		int index = indexOf(m.group(1));
		if (index < 0) {
			return Optional.empty();
		}
		long eraYear = m.group(2).equals("元") ? 1 : parse(m.group(2));
		if (eraYear < 1 || eraYear > Integer.MAX_VALUE / 2) {
			return Optional.empty();
		}
		int gregorian = EraTable.ERAS.get(index).startYear() + (int) eraYear - 1;
		if (gregorian > EraTable.endYear(index)) {
			return Optional.empty();
		}
		return Optional.of(gregorian);
	}

	static List<EraYear> fromGregorian(int year) {
		List<EraYear> result = new ArrayList<>();
		for (int i = 0; i < EraTable.ERAS.size(); i++) {
			EraTable.Era era = EraTable.ERAS.get(i);
			if (year >= era.startYear() && year <= EraTable.endYear(i)) {
				result.add(new EraYear(era.name(), year - era.startYear() + 1));
			}
		}
		return result;
	}

	private static int indexOf(String name) {
		for (int i = 0; i < EraTable.ERAS.size(); i++) {
			if (EraTable.ERAS.get(i).name().equals(name)) {
				return i;
			}
		}
		return -1;
	}

	/** Digits as ASCII, full-width or kanji numerals; -1 if not a number. */
	private static long parse(String numeral) {
		return KanjiNumeralConverter.toNumber(Normalizer.normalize(numeral, Normalizer.Form.NFKC)).orElse(-1L);
	}

}
