# 11: Device lists and Lists page

**What to build:** Lists live in IndexedDB through idb (with a fake IndexedDB for tests, both pinned). The Lists page creates, renames and deletes lists (delete asks to confirm) and explains how to start when there are none.

**Blocked by:** 03

**Covers:** R17.1, [R17.3: device-only storage], [R17.5: the 100-list cap], [R23.2: manage lists]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t11`)

- [x] R17.1's criterion holds: a renamed list keeps its entries after a page reload.
- [x] Deleting a list asks for confirmation, and cancelling keeps it.
- [x] A 101st list is refused with a clear message.
- [x] With no lists, the page explains how to make one.
- [x] R17.3 holds: list creation, rename and deletion make no request to the services.
- [x] idb and the fake IndexedDB package are pinned by the app's exact-version and two-week-old rule.
