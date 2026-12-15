# 07: Sentences by id and by word

**What to build:** A new sentences module with its own security chain and CORS returns one sentence by id and searches sentences by headword, paged.

**Blocked by:** None (can start immediately)

**Covers:** R4.1, R4.2

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t07`)

- [x] Sentence 170682 returns 200, without the raw index words
- [x] An unknown id returns 404, and a retired sentence is returned unchanged
- [x] Searching by the headword 食べる returns only sentences listing it, the seed good-example sentence first, then shorter ones, then by id
- [x] A headword with no sentences returns an empty page
- [x] SentencesModuleIT passes
