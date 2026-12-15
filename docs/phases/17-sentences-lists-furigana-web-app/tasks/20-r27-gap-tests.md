# 20: R27 gap tests

**What to build:** Updater integration tests for the untested retirement rows.

**Blocked by:** None (can start immediately)

**Covers:** R27.3, R27.5, R27.6, R27.4 [stated check]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t20`)

- [ ] A failed run retires nothing
- [ ] A hash-skip retires nothing
- [ ] Every changed-file run logs the would-retire count
- [ ] The search delete happens before the Postgres update
- [ ] A file leaving under 98% of entries active retires nothing and logs a warning (R27.4's criterion holds)
