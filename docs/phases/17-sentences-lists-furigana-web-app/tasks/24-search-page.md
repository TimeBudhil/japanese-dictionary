# 24: Search page

**What to build:** The search box runs only on Enter or the button, with grouped, paged results, an error state, a loading indicator and an explanation for empty results.

**Blocked by:** 23

**Covers:** R20.1, R20.4, R20.6, N4.1 [search page]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t24`)

- [ ] Typing makes no request
- [ ] Enter on taberu shows 食べる first
- [ ] A forced 500 shows an error message, and a response delayed over 1 s shows a loading indicator
- [ ] An empty result for tabenakatta shows how it was read
- [ ] axe reports no WCAG AA violations on this page, and it works by keyboard
