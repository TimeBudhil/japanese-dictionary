# 05: Furigana spoke

**What to build:** A new furigana spoke imports JmdictFurigana, pinned to a release and matched to vocab by writing + reading, into ordered segment rows.

**Blocked by:** None (can start immediately)

**Covers:** R14.7

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t05`)

- [x] A new migration adds the furigana table with ordered segment rows
- [x] The spoke is pinned to a JmdictFurigana release
- [x] Every common vocab writing with kanji that JmdictFurigana lists has segments (R14.7's criterion holds)
- [x] An entry with no vocab match is logged and skipped
- [x] The module integration test passes on small copies of real entries

_Note:_ Full load (JMdict 219,524 entries; JmdictFurigana 2.3.1+2026-11-25): 237,058 listed entries stored and the 4 left out had no vocab match, so none that matches vocab lacks segments. 472 of 26,494 common kanji writings (1.8%) are absent from JmdictFurigana itself (an upstream gap, e.g. 御終い, 安母尼亜, 執拗い).
