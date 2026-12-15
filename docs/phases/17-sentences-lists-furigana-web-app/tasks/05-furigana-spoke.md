# 05: Furigana spoke

**What to build:** A new furigana spoke imports JmdictFurigana, pinned to a release and matched to vocab by writing + reading, into ordered segment rows.

**Blocked by:** None (can start immediately)

**Covers:** R14.7

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t05`)

- [x] A new migration adds the furigana table with ordered segment rows
- [x] The spoke is pinned to a JmdictFurigana release
- [ ] Every common vocab writing that contains kanji has segments (R14.7's criterion holds)
- [x] An entry with no vocab match is logged and skipped
- [x] The module integration test passes on small copies of real entries

_Unverified:_ "Every common vocab writing that contains kanji has segments" ran on a full load (real JMdict, 219,524 entries; real JmdictFurigana 2.3.1+2026-11-25, 237,058 stored, 4 skipped for no vocab match) and does not hold. 472 of 26,494 kanji writings of common entries have no furigana row (about 1.8%), and 2,732 of 30,956 writing+reading pairs are missing. Examples: 御終い, 安母尼亜, 執拗い, あっとゆう間に, に関しちゃ, 彼処|アソコ. The writings are absent from JmdictFurigana.txt itself (grep finds no line), so this is an upstream gap, not a matching bug. The `common` flag is per entry, so these are mostly rare or irregular writings of common entries; the stored data has no per-writing priority to tell them apart.
