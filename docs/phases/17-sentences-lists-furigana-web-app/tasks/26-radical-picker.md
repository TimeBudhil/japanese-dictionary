# 26: Radical picker

**What to build:** A radical picker opened from a button beside the search box, grouped by stroke count.

**Blocked by:** 24

**Covers:** R21.1, R20.7 [radical picker button], N4.1 [radical picker]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t26`)

- [x] Picking 化 and 木 shows 休 and 体
- [x] Clicking 休 puts it in the box without searching
- [x] axe reports no WCAG AA violations on this page, and it works by keyboard

_Unverified:_ The axe item is only partly checked: axe ran under jsdom with the picker open, and keyboard use was tested, but jsdom axe does not measure contrast (4.5:1) and no real-browser run was made (headless runs: 0). All items ran on MSW-mocked services responses, not a live services run.
