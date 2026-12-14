# 06: Unified search endpoint

**What to build:** `GET /api/v1/search` with `q`, `types`, `page` and `size` in the `search` module. It calls the vocabulary, kanji and names modules only through their public APIs, ranks all candidates together with the comparator, drops retired entries and returns the page slice. A mixed search fetches the first (page+1)×size candidates from each type, ranks them and slices (D125). This task reads the input as typed; romaji, deinflection, `lang` and the input report come in task 07.

**Blocked by:** 02, 04

**Covers:** R7.1, R7.4, R7.2 [modules called only through their public APIs]

**Status:** `🟡` in progress (branch `phase/03-search-and-ranking-t06`)

- [ ] R7.1's criterion holds: `types=kanji` returns only kanji, no `types` returns only vocabulary and kanji, and an unknown type returns 400
- [ ] `types=vocabulary,kanji` returns one ranked list mixing both types
- [ ] R7.4's criterion holds: searching a retired entry's headword does not return it
- [ ] A query over 100 characters, `size` 0 or 101, a negative `page`, and a page past 10,000 hits each return 400
- [ ] R7.2's criterion on modules holds: `verify()` in `ModularityTests` passes
- [ ] `SearchModuleIT` exists and passes on seed data
