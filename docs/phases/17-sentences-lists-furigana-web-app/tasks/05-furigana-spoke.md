# 05: Furigana spoke

**What to build:** A new furigana spoke imports JmdictFurigana, pinned to a release and matched to vocab by writing + reading, into ordered segment rows.

**Blocked by:** None (can start immediately)

**Covers:** R14.7

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t05`)

- [ ] A new migration adds the furigana table with ordered segment rows
- [ ] The spoke is pinned to a JmdictFurigana release
- [ ] Every common vocab writing that contains kanji has segments (R14.7's criterion holds)
- [ ] An entry with no vocab match is logged and skipped
- [ ] The module integration test passes on small copies of real entries
