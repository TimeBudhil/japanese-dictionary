# 03: Words using this kanji

**What to build:** The vocabulary list accepts `containsKanji=` and returns the active words whose writing contains that kanji, common words first, paged. Retired words are left out.

**Blocked by:** None (can start immediately)

**Covers:** R1.5

**Status:** `✅` verified (branch `phase/03-search-and-ranking`)

- [x] R1.5's criterion holds: `containsKanji=猫` on seed data returns 猫 and 猫タワー, with 猫 (common) first
- [x] The list is paged by `page` and `size`
- [x] A retired word containing the kanji is not returned
- [x] `VocabularyModuleIT` covers these cases

_Verified 2026-12-14:_ `VocabularyModuleIT` passes (8/8) on the regenerated seed, including the three `containsKanji` cases.
