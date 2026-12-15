# 27: Drawing pad

**What to build:** A drawing pad opened from a button beside the search box recognizes a drawn kanji in the browser with the vendored KanjiCanvas.

**Blocked by:** 24

**Covers:** R21.3, R20.7 [drawing pad button], N4.1 [drawing pad]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t27`)

- [x] Drawing 猫 lists 猫 among the first 10 candidates
- [x] No network request is sent while drawing
- [x] Clicking a candidate puts it in the box
- [x] axe reports no WCAG AA violations on this page, and it works by keyboard

_Note:_ axe passes on the open pad, and every pad control (open, close on Escape with focus returned, candidate pick) works by keyboard. Drawing itself is pointer or touch only by design; the radical picker (task 26) is the keyboard way to find a kanji (user decision, 2026-12-15). Checked in jsdom with a stubbed canvas, not a real browser.
