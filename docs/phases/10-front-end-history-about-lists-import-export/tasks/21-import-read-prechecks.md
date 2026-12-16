# 21: Import file read and pre-checks

**What to build:** A stateless lists import endpoint reads a CSV, TSV or Anki deck and returns its rows, storing nothing, and the upload limit allows 50 MB. The web app checks size, row count and format before any lookup is made (D171, D168).

**Blocked by:** 18

**Covers:** [R19.1: reading the file], R19.3, [R23.3: import from a list page]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t21`)

- [x] The endpoint returns the rows of a CSV, a TSV and an Anki deck, and stores nothing.
- [x] A malformed file returns a 400 problem detail.
- [x] R19.3's criterion holds: a 60 MB file shows a reason and makes no API calls.
- [x] A file over 50,000 rows or of the wrong format shows a reason and makes no lookup calls.
- [x] An Import button on the list page opens the file picker.
