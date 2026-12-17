# 20: Kanji column on its own request

**What to build:** The results page requests its columns separately (R44.4, D210). The main column searches the selected types other than kanji and is paged; when kanji is selected (or no chip is picked), the kanji side column or strip makes its own `types=kanji` request for the first 20 kanji, with a "more kanji" link to the kanji-only search, and doesn't change with the main column's page. With only Kanji selected the main column shows the kanji, paged. This touches `SearchPage` and its data fetching. The URL stays `/search?q=&types=&lang=&page=`, and `page` pages the main column. The results pager's previous and next buttons get `.btn` (R41.1).

**Blocked by:** None (can start immediately)

**Covers:** R44.4, R41.1 [results pager buttons]

**Status:** `🔵` built, not verified (branch `phase/18-front-end-refinement`)

- [x] R44.4's criterion holds: `af` shows its vocabulary on page 1 beside its kanji, and page 2 keeps the same kanji column.
- [x] An MSW test with "af"-like data (many kanji, vocabulary behind them in a mixed ranking) shows vocabulary beside kanji on page 1.
- [x] The "more kanji" link opens `types=kanji` for the same query; with only Kanji selected the main column shows the kanji, paged.
- [ ] The results pager's previous and next buttons use `.btn` and show no browser-default look.
- [x] Axe reports no violations on the results page; the lint passes.

_Amended 2026-12-16:_ R44.4 was amended (D210): one pager now drives both columns and the 'More kanji' link is gone. Task 22 changes the pager; task 20 stays as built.

_Unverified:_ the pager buttons carry the `.btn` class (asserted in KanjiColumn.test.tsx), but jsdom cannot show that no browser-default look remains; a manual look at the results pager is still needed.
