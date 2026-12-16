# 07: Reading pages

**What to build:** The word, kanji, name and sentence pages follow the VISUAL-IDENTITY reading layouts, with a reading column and a breadcrumb back to the search results URL. The kanji page puts the character beside its label and value table.

**Blocked by:** 03, 04

**Covers:** R37.5

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t07`)

- [ ] R37.5's criterion holds: a word page has a 680 px reading column with a breadcrumb back to the results.
- [ ] R37.5's criterion holds: a kanji page puts the character beside its label and value table.
- [ ] The name and sentence pages use the same column and breadcrumb.
- [ ] The breadcrumb returns to the same search, with the query intact.
- [ ] axe passes on all four pages.

_Unverified:_ the 680 px column (items 1 and 3): the one headless run measured 712 px (680 plus padding), I set `box-sizing: border-box` to fix it, and the cap on headless runs stopped a re-run. Run `npx playwright test e2e/quality.spec.ts -g R37.5` to confirm. The breadcrumb on the name and sentence pages is covered by tests.
