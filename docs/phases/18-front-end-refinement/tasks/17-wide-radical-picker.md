# 17: Wide radical picker layout

**What to build:** On desktop (960 px and wider) the radical picker popover is about 670 px wide, a width token used for this popover only (D206). The matches area sits on top and scrolls inside itself (max-height token). Below it the radicals show as one row per stroke count, with the stroke number at the row's start and fixed-size cells (cell-size token) in a grid; stroke counts never share a row. Below 960 px the popover spans the width as now and the radicals area scrolls inside itself while the matches stay above. Built before task 09, which greys out cells in this grid.

**Blocked by:** None (can start immediately)

_Note: the picker paging work is already on the phase branch; the user verifies it together with this task after this task lands, because the old picker layout was too hard to test._

**Covers:** R39.4

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t17`)

- [x] R39.4's criterion holds: at 1280 px the popover is about 670 px wide (manual, D189).
- [x] 化 + 木 shows its matches above the radicals.
- [x] Each stroke count is its own row element with its number first.
- [x] The matches and radicals areas are separate scroll containers, so scrolling the radicals never moves the matches.
- [x] Below 960 px the popover spans the width and the radicals area scrolls inside itself.
- [x] Existing picker tests and axe stay green; the lint passes.
