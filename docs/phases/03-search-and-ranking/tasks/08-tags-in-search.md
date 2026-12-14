# 08: Tags in search

**What to build:** `tags=` on `GET /api/v1/search` filters by part of speech or misc code, using the vocabulary filter from task 05. With `tags=`, search covers vocabulary only, even when `types` is empty (D126). It works with or without `q`.

**Blocked by:** 05, 06

**Covers:** R7.5 [search integration]

**Status:** `🟡` in progress (branch `phase/03-search-and-ranking-t08`)

- [ ] R7.5's criterion holds: `tags=slang` returns only words tagged slang, and an unknown tag returns 400
- [ ] `tags=` with no `types` returns only vocabulary
- [ ] An explicit non-vocabulary type together with `tags=` returns 400 (D126)
- [ ] `tags=` with no `q` returns the tagged words, paged
- [ ] Several tags together must all match (AND)
- [ ] `SearchModuleIT` covers these cases
