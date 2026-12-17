# 24: Visible grey-out and home options

**What to build:** Two fixes the user found on the preview. On home, the options popover's "Search in" and "Input language" fieldsets render empty because the large-search CSS collapses the checkboxes and radios; fix the home CSS so they show as on results pages (R38.4). Disabled radical cells in the picker drop to 25% opacity with no border and `cursor: not-allowed`, so the grey-out is easy to see (R39.3, D213).

**Blocked by:** None (can start immediately)

**Covers:** R39.3, R38.4

**Status:** `✅` verified (branch `phase/18-front-end-refinement`)

- [x] On home, with the options popover open, a headless browser check finds every checkbox and radio with non-zero width and height.
- [x] After picking 亻 in the radical picker, a headless browser check finds a disabled radical whose computed opacity is 0.3 or lower, with no border and `cursor: not-allowed`.
- [x] The options popover on a results page looks the same as before (no regression), and the options popover on home matches it.
- [x] Axe reports no violations on home with the options popover open and on the picker with radicals greyed; the lint passes (tokens only).

_Verified by the user on screen (popover shows on home and results; grey-out clearly faded), 2026-12-16. The popover was broken on results too before this fix, so "same as before" means "renders like home"; its restyle to match the chips is task 26._
