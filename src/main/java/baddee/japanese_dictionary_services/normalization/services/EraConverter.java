package baddee.japanese_dictionary_services.normalization.services;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import baddee.japanese_dictionary_services.normalization.EraYear;

/** Converts era years to Gregorian years and back using {@link EraTable} (R5.2). */
final class EraConverter {

	private static final Pattern ERA_YEAR = Pattern.compile("(\\p{IsHan}+)(元|[0-9]+)年");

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
		int eraYear = m.group(2).equals("元") ? 1 : parse(m.group(2));
		if (eraYear < 1) {
			return Optional.empty();
		}
		int gregorian = EraTable.ERAS.get(index).startYear() + eraYear - 1;
		boolean hasEnd = index + 1 < EraTable.ERAS.size();
		if (hasEnd && gregorian > EraTable.ERAS.get(index + 1).startYear()) {
			return Optional.empty();
		}
		return Optional.of(gregorian);
	}

	static List<EraYear> fromGregorian(int year) {
		List<EraYear> result = new ArrayList<>();
		for (int i = 0; i < EraTable.ERAS.size(); i++) {
			EraTable.Era era = EraTable.ERAS.get(i);
			boolean hasEnd = i + 1 < EraTable.ERAS.size();
			if (year >= era.startYear() && (!hasEnd || year <= EraTable.ERAS.get(i + 1).startYear())) {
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

	private static int parse(String digits) {
		try {
			return Integer.parseInt(digits);
		}
		catch (NumberFormatException e) {
			return -1;
		}
	}

}
