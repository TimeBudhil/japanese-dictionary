# 05: Tag filter on vocabulary

**What to build:** First, in the updater (X13, D96), the `jmdict` spoke indexes each vocabulary sense's part of speech and misc codes on the `vocab` Elasticsearch document, and the data is re-imported. Then the vocabulary module's public API filters its candidates by tag codes (part of speech or misc), combined with AND, with or without a query. An unknown tag code is rejected with 400. This is the vocabulary-module part of the `tags=` filter; the search integration is task 08.

**Blocked by:** 01

**Covers:** R14.9, R7.5 [the vocabulary-module filter only]

**Status:** `🟡` in progress (branch `phase/03-search-and-ranking-t05`)

- [ ] R14.9's criterion holds: after re-import, seed and full-load `vocab` documents carry POS and misc codes, committed in the updater first
- [ ] Filtering by `slang` returns only words tagged slang
- [ ] Two tags together return only words that carry both (AND)
- [ ] A tag filter with no query returns the tagged words, paged
- [ ] A tag filter with a query narrows the query's results
- [ ] An unknown tag returns 400
- [ ] `VocabularyModuleIT` covers these cases
