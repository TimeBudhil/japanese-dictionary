# 08: Radical picker paging and stroke groups

**What to build:** The radical picker loads matches 100 at a time (`size=100`); More appends the next page and is gone on the last page. Matches sit under stroke-count headings that are `.btn-text` buttons: a click sets `strokes=` and resets paging, a second click clears it. A new selection resets paging and the stroke filter. With nothing selected there is no matches area, and a selection matching nothing shows a "no matches" message. The match buttons are spaced with a gap from the spacing tokens (D200).

**Blocked by:** 07

**Covers:** R39.1, R39.2, R38.7 [picker match buttons]

**Status:** `✅` verified (branch `phase/18-front-end-refinement`)

- [x] R39.1's criterion holds: selecting 口 shows 100 matches and More, clicking More appends the next 100, and More is gone on the last page.
- [x] R39.2's criterion holds: 化 + 木 shows 休 under 6 and 体 under 7, and clicking 7 sends `strokes=7`.
- [x] Clicking the active heading again clears the stroke filter.
- [x] Changing the selection resets paging to the first page and clears the stroke filter.
- [x] Nothing selected shows no matches area, and an empty result shows "no matches".
- [x] R38.7's criterion holds for the picker: no two match buttons touch.

_Verified by the user on screen after task 21 (亻 + 木, stroke filter and reset, More paging, empty states, spacing), 2026-12-16; RadicalPicker.test.tsx passes._
