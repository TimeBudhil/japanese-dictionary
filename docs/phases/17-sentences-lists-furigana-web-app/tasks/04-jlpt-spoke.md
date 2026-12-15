# 04: JLPT spoke

**What to build:** A new jlpt spoke imports OpenJLPT, pinned to a release and joined on its word id, and fills a JLPT level on vocab rows.

**Blocked by:** None (can start immediately)

**Covers:** R14.4

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t04`)

- [ ] A new migration adds the JLPT column
- [ ] The spoke is pinned to an OpenJLPT release
- [ ] Vocab rows carry a JLPT level
- [ ] A word id with no vocab row is logged and skipped, and the run continues
- [ ] The module integration test passes on small copies of real OpenJLPT entries
