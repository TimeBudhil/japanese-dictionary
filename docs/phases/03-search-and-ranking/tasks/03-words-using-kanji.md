# 03: Words using this kanji

**What to build:** The vocabulary list accepts `containsKanji=` and returns the active words whose writing contains that kanji, common words first, paged. Retired words are left out.

**Blocked by:** None (can start immediately)

**Covers:** R1.5

**Status:** `🔵` built, not verified (branch `phase/03-search-and-ranking`)

- [ ] R1.5's criterion holds: `containsKanji=猫` on seed data returns 猫 and 猫タワー, with 猫 (common) first
- [ ] The list is paged by `page` and `size`
- [ ] A retired word containing the kanji is not returned
- [x] `VocabularyModuleIT` covers these cases

_Unverified:_ the first three items need the Docker-only `VocabularyModuleIT` (Testcontainers Postgres and Elasticsearch), and this machine has no Docker. Their cases are written and compile (`containsKanjiListsActiveWordsUsingItCommonFirst`, `containsKanjiIsPagedByPageAndSize`, `retiredWordContainingTheKanjiIsNotReturned`); the controller's parameter handling and the wildcard query text are covered by plain unit tests that pass.
