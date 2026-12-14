# 01: Tag codes in the updater and service (X10)

**What to build:** The updater's `jmdict` spoke stores part of speech and misc tags as JMdict codes (such as `n`, `v1`, `sl`) in Postgres and Elasticsearch instead of expanded text, and the data is re-imported. The dictionary service's vocabulary API then returns those codes on each sense. The updater change is built and committed in the updater first (D96, D124).

**Blocked by:** None (can start immediately)

**Covers:** R14.6

**Status:** `🔵` built, not verified (branch `phase/03-search-and-ranking`)

- [ ] R14.6's criterion holds: rows hold `n`, `v1`, not expanded text
- [ ] The updater's `JmdictModuleIT` asserts codes and passes
- [x] The updater change is committed in the updater repo before the service change
- [ ] After re-import, a word's senses in Elasticsearch carry codes for part of speech and misc
- [ ] A vocabulary detail response returns codes for part of speech and misc on each sense
- [ ] `VocabularyModuleIT` passes with the code values

_Unverified:_ items 1, 2, 4, 5 and 6 need Docker (Testcontainers ITs and a re-import), which this machine lacks (D100). Built: updater branch `x10-tag-codes` (worktree `/Users/budhilscomputer/repos/japanese-dictionary-updater-component/.worktrees/x10-tag-codes`, commit 97450ce) keeps entity names for `pos`/`misc` (`JmdictParserTest` passes); `JmdictModuleIT` asserts codes. Here `seed.sql` holds codes, `VocabularyModuleIT` expects them (`v1`, `vt`, `sl`), and the unit suite passes (401 tests). Item 4: the updater's `VocabDocument` has no POS/misc field today, so ES senses carry no tags until a later task adds one for `tags=`.
