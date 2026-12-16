# 09: Search history

**What to build:** The newest 50 searches are kept in local storage, with a repeat moving to the top. The History page lists them with Clear and an off switch (D175).

**Blocked by:** 03

**Covers:** R22.1

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t09`)

- [x] R22.1's criterion holds: past searches are listed newest first, and a repeat moves to the top rather than duplicating.
- [x] R22.1's criterion holds: no network request contains the history.
- [x] Clear empties the list.
- [x] Turning history off keeps nothing, and the History page says it is off.
- [x] Only the newest 50 are kept, and axe passes.
