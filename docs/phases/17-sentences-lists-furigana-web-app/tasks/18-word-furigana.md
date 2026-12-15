# 18: Word furigana

**What to build:** Word detail returns furigana segments aligning each kanji run with its kana, with a nullable reading.

**Blocked by:** 05, 06

**Covers:** R9.1

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t18`)

- [x] 食べる returns 食:た and べる
- [ ] 今日 returns one segment read きょう
- [x] A kana-only word returns segments with no reading, not an error
- [x] The furigana integration test passes on seed data

_Unverified:_ 今日 returns one segment read きょう: the seed has no 今日 entry (small copies, D77), so `FuriganaModuleIT.aCompoundReadAsOneUnitIsOneSegment` checks the same case on 日本 (one segment にほん); the literal 今日 needs a seed regeneration.
