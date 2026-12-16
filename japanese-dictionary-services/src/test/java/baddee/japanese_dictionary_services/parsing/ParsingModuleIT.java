package baddee.japanese_dictionary_services.parsing;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import baddee.japanese_dictionary_services.support.IntegrationTest;
import baddee.japanese_dictionary_services.vocabulary.FuriganaSegment;

/** R35.1 linking part (D172, D118) against the seed data: sentence 170682 最近の猫はネズミを食べない。 */
class ParsingModuleIT extends IntegrationTest {

	@Autowired
	private ParsingApi parsing;

	@Test
	void parseLinksWordsToEntriesAndFuriganaInOrder() {
		List<ParsedWord> words = parsing.parse("最近の猫はネズミを食べない。");

		assertThat(words).extracting(ParsedWord::surface)
				.containsExactly("最近", "の", "猫", "は", "ネズミ", "を", "食べない");
		ParsedWord cat = words.get(2);
		assertThat(cat.dictionaryForm()).isEqualTo("猫");
		assertThat(cat.entSeq()).isEqualTo(1467640L);
		assertThat(cat.furigana()).containsExactly(new FuriganaSegment("猫", "ねこ"));
		ParsedWord eat = words.get(6);
		assertThat(eat.dictionaryForm()).isEqualTo("食べる");
		assertThat(eat.entSeq()).isEqualTo(1358280L);
		assertThat(eat.furigana()).containsExactly(new FuriganaSegment("食", "た"), new FuriganaSegment("べる", null));
		assertThat(words.get(1).entSeq()).isNull();
		assertThat(words.get(1).furigana()).isEmpty();
	}
}
