# 24: Smoke path for phase 10

**What to build:** The Playwright smoke test (D170) gains the path: search 私は学生です, see the breakdown row, open 学生, add it to a new list, export CSV.

**Blocked by:** 08, 13, 18

**Covers:** [R35.2: breakdown in the smoke path], [R23.2: add from a detail page in the smoke path], [R18.2: CSV export in the smoke path]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t24`)

- [x] The path passes against the services on seed or full data via npm run test:smoke.
- [x] The existing word-of-the-day smoke check still passes.
- [x] The exported CSV contains 学生.

