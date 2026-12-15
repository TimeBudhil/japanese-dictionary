# 17: Sentence search on new analyzers

**What to build:** Sentence text search moves to the new analyzers, and the default-analyzer clause of D98 ends.

**Blocked by:** 02, 06, 08

**Covers:** R4.3 [match quality after the analyzers]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t17`)

- [x] The query eat still returns sentences whose English contains eat
- [x] A Japanese variant or token query now matches
- [x] The default-analyzer wording on R4.3 is cleared
