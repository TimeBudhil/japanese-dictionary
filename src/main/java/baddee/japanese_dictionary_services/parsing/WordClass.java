package baddee.japanese_dictionary_services.parsing;

/**
 * The word class a deinflection candidate assumes (D119). Each value carries the JMdict part-of-speech
 * tag that vocabulary entries use, so {@code search} can keep candidates whose POS matches.
 */
public enum WordClass {

	/** The input itself, no step undone: any class could apply. */
	UNSPECIFIED(null),
	ICHIDAN("v1"),
	GODAN_U("v5u"),
	GODAN_K("v5k"),
	/** 行く and compounds: its te and ta forms are って and った. */
	GODAN_K_IKU("v5k-s"),
	GODAN_G("v5g"),
	GODAN_S("v5s"),
	GODAN_T("v5t"),
	GODAN_N("v5n"),
	GODAN_B("v5b"),
	GODAN_M("v5m"),
	GODAN_R("v5r"),
	ADJ_I("adj-i"),
	ADJ_NA("adj-na"),
	/** する and compounds of a noun with する. */
	VS_I("vs-i"),
	/** 来る, in kanji or kana. */
	VK("vk");

	private final String posTag;

	WordClass(String posTag) {
		this.posTag = posTag;
	}

	/** The JMdict POS tag, or null for {@link #UNSPECIFIED}. */
	public String posTag() {
		return posTag;
	}

}
