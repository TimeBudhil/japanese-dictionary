# 19: Sentence furigana

**What to build:** Sentence detail carries furigana for each kanji word, computed by lookup from the word segments and not stored.

**Blocked by:** 10, 18

**Covers:** R9.2

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t19`)

- [ ] Every kanji run in sentence 170682 has a reading segment
- [x] A word with no stored furigana shows without a reading and breaks nothing

_Unverified:_ item 1 (every kanji run in sentence 170682 has a reading segment): the seed has no vocab entry or furigana for 最近, so that run has no reading (猫 and 食べる do). Needs 最近 added to the seed (a regeneration from a full load, Docker) or a decision to fall back to the parser's reading.
