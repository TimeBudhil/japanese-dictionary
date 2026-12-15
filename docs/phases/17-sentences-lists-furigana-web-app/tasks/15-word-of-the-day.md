# 15: Word of the day

**What to build:** One common, non-retired word, the same for every caller on a UTC date, picked from the date alone with nothing stored.

**Blocked by:** 11

**Covers:** R10.1

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t15`)

- [x] Two calls on the same date return the same entry
- [x] The next UTC date returns a different entry
- [x] The word is common and not retired
- [x] It works under the read-only login

_Note:_ the seed has nine common words, so the test dates differ under the pick rule (SHA-256 of the ISO date, first 8 bytes unsigned, mod count, over common words by id): 2026-12-15 gives index 4 (1343950), 2026-12-16 gives index 2 (1012840). The pick reads the count and the id-ordered offset from Postgres through `VocabularyApi.countCommon` and `findCommonAt`, so it has no 10,000-hit limit; a unit test covers an index of 14,394. The retired check retires seed word 1343950 (retired_at set, search document deleted), covers all eight remaining words over 400 dates, then restores it.
