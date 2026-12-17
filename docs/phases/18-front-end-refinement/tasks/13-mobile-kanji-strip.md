# 13: Mobile kanji strip

**What to build:** Below 760 px the kanji on the results page show as one row of kanji characters above the vocabulary rows, each a link to its kanji page, with no meanings (D203). The strip scrolls sideways inside itself, never the page. At 760 px and wider the side column stays as it is.

**Blocked by:** 12

**Covers:** R44.2

**Status:** `🔵` built, not verified (branch `phase/18-front-end-refinement`)

- [x] R44.2's criterion holds: at 360 px, searching 食べる shows the kanji strip above the first vocabulary row (manual for layout, D189).
- [x] Each kanji in the strip links to its kanji page.
- [x] A long strip scrolls sideways inside the strip and the page has no horizontal scroll.
- [ ] At 760 px and wider the kanji stay in the side column with their meanings.

_Unverified:_ the 760 px side-column item: the headless run was capped at one and covered 360 px only; the desktop grid rules are unchanged apart from explicit column placement, and no jsdom test can measure layout (D189).
