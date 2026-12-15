package baddee.japanese_dictionary_services.lists.services;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import baddee.japanese_dictionary_services.kanji.KanjiApi;

/** Which kanji a kanji list holds, and how to fetch a page of them through {@link KanjiApi} (D10). */
enum KanjiListSource {

	GRADE {
		@Override
		Page<?> page(KanjiApi kanji, int value, Pageable pageable) {
			return kanji.findByGrade(value, pageable);
		}
	},
	JOYO {
		@Override
		Page<?> page(KanjiApi kanji, int value, Pageable pageable) {
			return kanji.findJoyo(pageable);
		}
	},
	OLD_JLPT {
		@Override
		Page<?> page(KanjiApi kanji, int value, Pageable pageable) {
			return kanji.findByOldJlpt(value, pageable);
		}
	},
	FREQUENCY {
		@Override
		Page<?> page(KanjiApi kanji, int value, Pageable pageable) {
			return kanji.findRanked(pageable);
		}
	};

	abstract Page<?> page(KanjiApi kanji, int value, Pageable pageable);
}
