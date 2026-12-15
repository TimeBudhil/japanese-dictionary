# 11: Lists catalogue and word lists

**What to build:** A new lists module with its own security chain and CORS serves a catalogue and a paged list by slug, read-only, with the word lists: common words, by part of speech, expressions and slang.

**Blocked by:** None (can start immediately)

**Covers:** R8.1, R8.2 [word lists]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t11`)

- [x] The catalogue lists every list slug
- [x] An unknown slug returns 404
- [x] A write request returns method-not-allowed
- [x] A word-list entry carries the same fields as a word search hit
- [x] ListsModuleIT passes
