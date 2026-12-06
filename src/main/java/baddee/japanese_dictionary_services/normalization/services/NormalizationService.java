package baddee.japanese_dictionary_services.normalization.services;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.normalization.EraYear;
import baddee.japanese_dictionary_services.normalization.KanaConversion;
import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/** Implements {@link NormalizationApi}. */
@Service
public class NormalizationService implements NormalizationApi {

	@Override
	public Optional<KanaConversion> romajiToKana(String text) {
		return RomajiConverter.convert(text);
	}

	@Override
	public Optional<Long> kanjiToNumber(String text) {
		return KanjiNumeralConverter.toNumber(text);
	}

	@Override
	public Optional<String> numberToKanji(String digits) {
		return KanjiNumeralConverter.toKanji(digits);
	}

	@Override
	public Optional<Integer> eraYearToGregorian(String text) {
		return EraConverter.toGregorian(text);
	}

	@Override
	public List<EraYear> gregorianToEraYears(int year) {
		return EraConverter.fromGregorian(year);
	}

}
