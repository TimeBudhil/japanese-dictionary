# 04: JLPT spoke

**What to build:** A new jlpt spoke imports OpenJLPT, pinned to a release and joined on its word id, and fills a JLPT level on vocab rows.

**Blocked by:** None (can start immediately)

**Covers:** R14.4

**Status:** `✅` verified (branch `phase/17-sentences-lists-furigana-web-app`)

- [x] A new migration adds the JLPT column
- [x] The spoke is pinned to an OpenJLPT release
- [x] Vocab rows carry a JLPT level
- [x] A word id with no vocab row is logged and skipped, and the run continues
- [x] The module integration test passes on small copies of real OpenJLPT entries
