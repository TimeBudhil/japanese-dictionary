# 23: Options apply at once

**What to build:** The options popover's type selector and Auto | Japanese | English toggle apply at once on a results page (R38.4, D212). In `Layout.tsx`, on `/search` the popover's `onTypes` and `onLang` navigate with the new params and page 0, so the search reruns as the chips do (D199); the popover does not close. On any other page they set Layout's local state as now, and the next search uses it. The chips and the popover stay in sync through the URL.

**Blocked by:** None (can start immediately)

**Covers:** R38.4

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t23`)

- [x] On `/search?q=sake`, picking English in the options popover sends `lang=en` at once and the results change, without Enter (MSW test).
- [x] On `/search?q=sake`, picking Names in the popover sends `types=names`, the Names chip shows selected and the popover stays open (MSW test).
- [x] On home, picking Names then pressing Enter sends `types=names` (MSW test).
- [x] Axe reports no violations on the results page with the popover open; the lint passes.
