# 09: Sentences in unified search

**What to build:** SentencesApi exposes both searches, and unified search uses it only when the sentences type is picked or the sentences tag is used.

**Blocked by:** 08

**Covers:** R4.4

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t09`)

- [ ] The module-structure check passes and search uses only SentencesApi
- [ ] The default search stays vocabulary and kanji
- [ ] Picking the sentences type returns sentences, ranked by match tier
- [ ] The sentences type combined with tags is rejected like any non-vocabulary type
