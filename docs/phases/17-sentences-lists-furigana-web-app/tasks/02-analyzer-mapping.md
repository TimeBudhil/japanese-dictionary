# 02: Analyzer mapping and re-import

**What to build:** The jmdict and tatoeba feeds get the multi-fields and the gloss keyword subfield, then a re-import runs. The POS and misc codes on the vocab document are only re-checked.

**Blocked by:** 01

**Covers:** R14.2, R29.1, R14.9, R29.3

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t02`)

- [x] The vocab document has keyword, tokenized and edge-ngram multi-fields
- [x] The example-sentence document has the same multi-fields
- [x] The glosses field has a keyword subfield, and an exact gloss query matches
- [x] The re-import completes
- [x] Verify only: after the re-import a vocab document still carries its senses' POS and misc codes (R14.9's criterion holds)
