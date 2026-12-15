# 27: Drawing pad

**What to build:** A drawing pad opened from a button beside the search box recognizes a drawn kanji in the browser with the vendored KanjiCanvas.

**Blocked by:** 24

**Covers:** R21.3, R20.7 [drawing pad button], N4.1 [drawing pad]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t27`)

- [ ] Drawing 猫 lists 猫 among the first 10 candidates
- [ ] No network request is sent while drawing
- [ ] Clicking a candidate puts it in the box
- [ ] axe reports no WCAG AA violations on this page, and it works by keyboard
