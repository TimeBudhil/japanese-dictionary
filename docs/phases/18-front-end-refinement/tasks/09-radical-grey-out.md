# 09: Radical grey-out

**What to build:** After each selection change the radical picker fetches the radicals with `selected=` and disables every radical marked unavailable. Selected radicals stay enabled so they can be deselected, and clearing the selection enables all. When the request fails, nothing is greyed and the picker keeps working.

**Blocked by:** 05, 08, 17, 21

**Covers:** R39.3

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t09`)

- [x] R39.3's criterion holds: after picking 化, every radical marked unavailable is greyed and disabled.
- [x] Selected radicals stay enabled and can be deselected.
- [x] Clearing the selection enables every radical.
- [x] A failed grey-out request greys nothing and the picker still works.
- [x] Each selection change sends one radicals request with `selected=`.

_Unverified:_ none by the unit seam (all five items pass in `RadicalPicker.test.tsx`). The mocked radicals route in `e2e/tools.spec.ts` now carries `available`; its one headless run failed in two tests: the axe test clicked a stale '化' name (task 21 renamed it '亻 (person)'; fixed after the run, not rerun) and the 360 px radicals-scroll test found nothing scrollable (untouched by this task).
