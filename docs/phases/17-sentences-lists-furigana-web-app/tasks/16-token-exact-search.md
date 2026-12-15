# 16: Japanese token and English exact search

**What to build:** Search uses the new analyzers: Japanese matches tokens and kana variants, and English has an exact gloss tier.

**Blocked by:** 02, 06

**Covers:** R1.4

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t16`)

- [x] The query cat ranks entries whose gloss is exactly cat first (R1.4's criterion holds)
- [x] A conjugated or kana-variant Japanese query finds its entry by token
