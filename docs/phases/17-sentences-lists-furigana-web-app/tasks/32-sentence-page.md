# 32: Sentence page

**What to build:** A sentence page with a shareable URL, linking each word to its word page.

**Blocked by:** 10, 23

**Covers:** R20.2 [sentence page], R26.4, N4.1 [sentence page]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t32`)

- [x] The sentence page URL loads directly
- [x] Clicking 食べ in sentence 170682 opens 食べる
- [x] A segment with no entry shows as plain text
- [x] axe reports no WCAG AA violations on this page, and it works by keyboard

_Note:_ checked by component tests with MSW fixtures (jsdom), not the live services; axe ran in jsdom, so contrast is not measured.
