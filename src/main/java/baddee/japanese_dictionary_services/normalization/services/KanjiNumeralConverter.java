package baddee.japanese_dictionary_services.normalization.services;

import java.util.Optional;

/** Kanji numeral table and conversion in both directions (D104, D109). */
final class KanjiNumeralConverter {

	private static final String DIGITS = "〇一二三四五六七八九";

	/** Units inside a group of four digits, largest first. */
	private static final String SMALL_UNITS = "千百十";
	private static final long[] SMALL_VALUES = { 1000, 100, 10 };

	/** Units that scale a group of four digits, largest first (up to 兆). */
	private static final String BIG_UNITS = "兆億万";
	private static final long[] BIG_VALUES = { 1_000_000_000_000L, 100_000_000L, 10_000L };

	private static final long MAX = 10_000_000_000_000_000L - 1;

	private KanjiNumeralConverter() {
	}

	static Optional<Long> toNumber(String text) {
		if (text == null || text.isEmpty()) {
			return Optional.empty();
		}
		if (text.chars().noneMatch(c -> SMALL_UNITS.indexOf(c) >= 0 || BIG_UNITS.indexOf(c) >= 0)) {
			return positional(text);
		}
		long total = 0;
		String rest = text;
		for (int i = 0; i < BIG_UNITS.length(); i++) {
			int at = rest.indexOf(BIG_UNITS.charAt(i));
			if (at < 0) {
				continue;
			}
			Optional<Long> group = group(rest.substring(0, at));
			if (group.isEmpty() || group.get() == 0) {
				return Optional.empty();
			}
			total += group.get() * BIG_VALUES[i];
			rest = rest.substring(at + 1);
		}
		if (!rest.isEmpty()) {
			Optional<Long> last = group(rest);
			if (last.isEmpty()) {
				return Optional.empty();
			}
			total += last.get();
		}
		return Optional.of(total);
	}

	/** Digits only, such as 二〇二五 or 2025: each character is one decimal place. */
	private static Optional<Long> positional(String text) {
		if (text.length() > 16) {
			return Optional.empty();
		}
		long value = 0;
		for (char c : text.toCharArray()) {
			int d = digit(c);
			if (d < 0) {
				return Optional.empty();
			}
			value = value * 10 + d;
		}
		return Optional.of(value);
	}

	/** A group below 10000: arabic digits (12), or coefficient-and-unit pairs (二千二十五, 5千). */
	private static Optional<Long> group(String text) {
		if (text.isEmpty()) {
			return Optional.empty();
		}
		if (text.chars().allMatch(c -> c >= '0' && c <= '9')) {
			return text.length() <= 4 ? positional(text) : Optional.empty();
		}
		long value = 0;
		int pos = 0;
		for (int i = 0; i < SMALL_UNITS.length(); i++) {
			int at = text.indexOf(SMALL_UNITS.charAt(i), pos);
			if (at < 0) {
				continue;
			}
			if (at == pos) {
				value += SMALL_VALUES[i];
			}
			else if (at == pos + 1 && digit(text.charAt(pos)) > 0) {
				value += digit(text.charAt(pos)) * SMALL_VALUES[i];
			}
			else {
				return Optional.empty();
			}
			pos = at + 1;
		}
		if (pos < text.length()) {
			// anything left must be one trailing digit; a leftover unit means 千千 or 十千
			if (pos != text.length() - 1 || digit(text.charAt(pos)) < 0) {
				return Optional.empty();
			}
			value += digit(text.charAt(pos));
		}
		return Optional.of(value);
	}

	private static int digit(char c) {
		if (c >= '0' && c <= '9') {
			return c - '0';
		}
		return DIGITS.indexOf(c);
	}

	static Optional<String> toKanji(String digits) {
		if (digits == null || digits.isEmpty() || digits.length() > 16
				|| !digits.chars().allMatch(c -> c >= '0' && c <= '9')) {
			return Optional.empty();
		}
		long value = Long.parseLong(digits);
		if (value == 0) {
			return Optional.of("〇");
		}
		if (value > MAX) {
			return Optional.empty();
		}
		StringBuilder out = new StringBuilder();
		for (int i = 0; i < BIG_UNITS.length(); i++) {
			long g = value / BIG_VALUES[i] % 10000;
			if (g > 0) {
				// the coefficient 一 is kept before 万, 億 and 兆 (一万), but dropped inside a group (千)
				out.append(groupToKanji(g, true)).append(BIG_UNITS.charAt(i));
			}
		}
		long last = value % 10000;
		if (last > 0) {
			out.append(groupToKanji(last, false));
		}
		return Optional.of(out.toString());
	}

	private static String groupToKanji(long g, boolean beforeBigUnit) {
		if (g == 1 && beforeBigUnit) {
			return "一";
		}
		StringBuilder out = new StringBuilder();
		for (int i = 0; i < SMALL_UNITS.length(); i++) {
			long d = g / SMALL_VALUES[i] % 10;
			if (d > 0) {
				if (d > 1) {
					out.append(DIGITS.charAt((int) d));
				}
				out.append(SMALL_UNITS.charAt(i));
			}
		}
		long ones = g % 10;
		if (ones > 0) {
			out.append(DIGITS.charAt((int) ones));
		}
		return out.toString();
	}

}
