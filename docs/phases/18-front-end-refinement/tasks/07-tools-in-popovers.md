# 07: Drawing pad and radical picker in popovers

**What to build:** The drawing pad and the radical picker open in ToolPopover, one at a time. Picking a kanji appends it to the search input, the popover stays open, the drawing pad clears, and no search runs until Enter (D185). The keyboard path through the radical picker works (D115), and when the radicals list fails to load, an error shows inside the popover. The drawing pad's candidate buttons are spaced with a gap from the spacing tokens and wrap into a grid that fills the popover width (D200).

**Blocked by:** 03, 06

**Covers:** R38.1 [drawing pad, radical picker], R38.3, R38.5, N4.1, R38.7 [drawing pad candidates]

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t07`)

- [x] Opening the drawing pad while the radical picker is open closes the picker, and each opens in the popover under the input.
- [x] R38.3's criterion holds: picking 休 then 体 leaves 休体 in the input, the popover open, the drawing pad cleared and no request to `/api/v1/search`.
- [x] R38.5's criterion holds: keyboard only, the radical picker takes 化 and 木, picks 休, and Esc returns focus to its icon.
- [x] Each tool icon has an accessible name and `aria-expanded`, and focus moves into the popover on open.
- [x] axe reports no violations with each popover open (N4.1).
- [x] A failed radicals load shows an error message inside the popover.
- [x] R38.7's criterion holds for the drawing pad: no two candidate buttons touch, and at 360 px 10 candidates show in at least 2 rows.
