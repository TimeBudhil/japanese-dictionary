# 01: Tag codes in the updater and service (X10)

**What to build:** The updater's `jmdict` spoke stores part of speech and misc tags as JMdict codes (such as `n`, `v1`, `sl`) in Postgres instead of expanded text, and the data is re-imported. The dictionary service's vocabulary API then returns those codes on each sense. The updater change is built and committed in the updater first (D96, D124).

**Blocked by:** None (can start immediately)

**Covers:** R14.6

**Status:** `✅` verified (branch `phase/03-search-and-ranking`)

- [x] R14.6's criterion holds: rows hold `n`, `v1`, not expanded text
- [x] The updater's `JmdictModuleIT` asserts codes and passes
- [x] The updater change is committed in the updater repo before the service change
- [x] A vocabulary detail response returns codes for part of speech and misc on each sense
- [x] `VocabularyModuleIT` passes with the code values

_Verified 2026-12-14:_ updater `JmdictModuleIT` passes (9/9) on `x10-tag-codes`; after a full re-import (snapshot `full-x10`) Postgres `sense_pos`/`sense_misc` hold codes (`n` 214,158 rows, `vs`, `exp`, `uk`, …); seed files were regenerated with `docker/generate-seed.py` and match the hand-converted codes; `VocabularyModuleIT` passes on the regenerated seed (`v1`, `vt`, `sl`). The Elasticsearch item moved to task 05 as X13 (R14.9): the updater's `VocabDocument` has no POS or misc field, and `tags=` is what needs one.
