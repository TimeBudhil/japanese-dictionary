# 27: Drawing pad

**What to build:** A drawing pad opened from a button beside the search box recognizes a drawn kanji in the browser with the vendored KanjiCanvas.

**Blocked by:** 24

**Covers:** R21.3, R20.7 [drawing pad button], N4.1 [drawing pad]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t27`)

- [x] Drawing 猫 lists 猫 among the first 10 candidates
- [x] No network request is sent while drawing
- [x] Clicking a candidate puts it in the box
- [ ] axe reports no WCAG AA violations on this page, and it works by keyboard

_Unverified:_ axe and the keyboard check. axe passes on the open pad and the pad opens, closes (Escape, focus returns to its button) and picks candidates by keyboard, but KanjiCanvas draws only with mouse or touch, so a keyboard-only user cannot draw; no keyboard alternative is specified in the docs. Also no real-browser run (jsdom with a stubbed canvas context).
