package baddee.japanese_dictionary_services.normalization.services;

import java.util.Optional;

import org.springframework.stereotype.Service;

import baddee.japanese_dictionary_services.normalization.KanaConversion;
import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/** Implements {@link NormalizationApi}. */
@Service
public class NormalizationService implements NormalizationApi {

	@Override
	public Optional<KanaConversion> romajiToKana(String text) {
		return RomajiConverter.convert(text);
	}

}
