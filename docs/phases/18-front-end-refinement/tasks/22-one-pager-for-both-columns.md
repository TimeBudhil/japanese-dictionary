# 22: One pager for both columns

**What to build:** One pager drives both results columns (R44.4, D210). In `SearchPage`, a shared `page` drives both requests: the main column's (selected types other than kanji) and the kanji column's own `types=kanji` request (20 kanji a page). The pager's total is the larger of the two totals. A column with no entries on the current page shows a short per-column 'no more' line (for example 'no more vocabulary'), with the strings in `strings.ts`. The 'More kanji' link and its string are removed. With only Kanji selected the main column shows the kanji, paged. The URL stays `/search?q=&types=&lang=&page=`.

**Blocked by:** None (can start immediately)

**Covers:** R44.4, R41.1 [results pager buttons stay `.btn`]

**Status:** `✅` verified (branch `phase/18-front-end-refinement`)

- [x] With MSW data for "af" (more than 20 kanji, little vocabulary), page 1 shows the vocabulary and the first 20 kanji with 'Page 1 of 2', and page 2 shows the remaining kanji and a 'no more vocabulary' line.
- [x] With only Kanji selected, the main column shows the kanji, paged; no 'More kanji' link or string remains.
- [x] Axe reports no violations on the results page; the lint passes.
- [x] The results pager's previous and next buttons keep `.btn`.

_Verified by the orchestrator on the phase tip: KanjiColumn.test.tsx (7 tests) and lint pass; no "More kanji" string remains._
