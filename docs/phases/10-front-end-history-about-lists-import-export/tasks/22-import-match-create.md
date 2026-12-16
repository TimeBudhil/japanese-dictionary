# 22: Import match and create list

**What to build:** Rows with type and id columns match exactly. Otherwise the first column is looked up: a single kanji as a kanji, anything else as an exact vocabulary writing or reading match. Four requests run at a time, with progress and cancel, and the matches become a new device list (D176).

**Blocked by:** 02, 12, 21

**Covers:** R19.1, [R23.3: import from a list page]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t22`)

- [x] R19.1's criterion holds: a file of 100 known words gives a list of 100 entries.
- [x] Type and id rows match exactly, without a search.
- [x] Progress is shown, and no more than 4 requests are in flight.
- [x] Cancelling stops the lookups and makes no list.
- [x] A file this app exported imports back to the same entries in the same order.
