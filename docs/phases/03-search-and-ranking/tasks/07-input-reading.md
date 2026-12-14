# 07: Reading the input

**What to build:** Search reads the input before it calls the modules: it detects the input type, honours `lang=auto|ja|en` (quoted input is always English), converts romaji to kana, and deinflects. Kana alternatives are tried only when the main spelling finds nothing (D120). Deinflection keeps only candidates that exist in vocabulary with a matching assumed word class (D119). The response carries an input report saying how the input was read, also when nothing is found, and offers the English search when `auto` converted.

**Blocked by:** 06

**Covers:** R7.2 [the detect, normalize, deinflect flow], R7.6, R7.7

**Status:** `🟡` in progress (branch `phase/03-search-and-ranking-t07`)

- [x] R7.2's criterion holds: `q=tabenakatta` finds 食べる, and it ranks first in `SearchModuleIT` (the phase's done-when)
- [x] R7.6's criterion holds: `q=tabenakatta` reports romaji, then たべなかった, then 食べる with the chain negative + past
- [x] The input report is returned, with an empty page, when nothing is found
- [x] R7.7's criterion holds: `q=sake` searches さけ and offers English, `q="sake"` and `q=sake&lang=en` search English, and `lang=fr` returns 400
- [x] `lang=ja` always converts romaji to kana
- [x] A romaji with two kana spellings tries the main spelling first and the alternative only when the main one finds nothing
- [x] A deinflection candidate that is not in vocabulary, or has a different word class, adds no results
