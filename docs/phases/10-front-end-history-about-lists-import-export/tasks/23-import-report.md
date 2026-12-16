# 23: Import report

**What to build:** Rows matching no entry, or more than one, are listed with their line numbers on the new list's page, not silently dropped.

**Blocked by:** 22

**Covers:** R19.2, R23.3

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t23`)

- [x] R19.2's criterion holds: the report lists each unmatched or ambiguous row with its line number.
- [x] Ambiguous rows are marked as ambiguous, and unmatched ones as unmatched.
- [x] R23.3's criterion holds: the report is shown on the list page after the import.
- [x] A fully matched import shows no report.
