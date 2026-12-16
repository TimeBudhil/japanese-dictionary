# 12: Results filter chips

**What to build:** Filter chips for Vocabulary, Kanji, Names and Sentences sit above the results and share state with the options popover's type selector through the URL (D199). They are multi-select toggles: clicking an active chip turns it off, and no chip on means vocabulary + kanji (D201). A chip rebuilds the search URL with `types=` changed and reruns the search. The chips also show on a search with no results, above the empty-state message (D202).

**Blocked by:** 06

**Covers:** R44.1

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t12`)

- [x] R44.1's criterion holds: clicking Kanji sends `types=kanji`, the options popover shows Kanji selected, and reloading the URL shows the same view.
- [x] Clicking a second chip adds its type, and clicking an active chip removes it.
- [x] With no chip on, no `types=` is sent.
- [x] A search with no results shows the chips above the empty-state message.
- [x] Each chip has `aria-pressed`, and axe reports no violations.
