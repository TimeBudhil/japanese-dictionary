# 05: Tag filter on vocabulary

**What to build:** First, in the updater (X13, D96), the `jmdict` spoke indexes each vocabulary sense's part of speech and misc codes on the `vocab` Elasticsearch document, and the data is re-imported. Then the vocabulary module's public API filters its candidates by tag codes (part of speech or misc), combined with AND, with or without a query. An unknown tag code is rejected with 400. This is the vocabulary-module part of the `tags=` filter; the search integration is task 08.

**Blocked by:** 01

**Covers:** R14.9, R7.5 [the vocabulary-module filter only]

**Status:** `🟡` in progress (branch `phase/03-search-and-ranking-t05`)

- [x] R14.9's criterion holds: after re-import, seed and full-load `vocab` documents carry POS and misc codes, committed in the updater first
- [x] Filtering by `slang` returns only words tagged slang
- [x] Two tags together return only words that carry both (AND)
- [x] A tag filter with no query returns the tagged words, paged
- [x] A tag filter with a query narrows the query's results
- [x] An unknown tag returns 400
- [x] `VocabularyModuleIT` covers these cases

_Verified 2026-12-14:_ updater branch `x13-vocab-tag-codes` (`JmdictModuleIT` 9/9 green); `jmdict` re-imported on the full-x10 stack (ES `vocab` recreated, 219,522 documents with `pos` and `misc`); seed files regenerated; `./mvnw verify` green on Docker, `VocabularyModuleIT` 13/13. Slang fixtures: やばい (1012840) and 猫 (1467640) carry `sl`. The tag code is the JMdict code (`sl`), not the word "slang" (D124). `tags` cannot be combined with `containsKanji` (400).
