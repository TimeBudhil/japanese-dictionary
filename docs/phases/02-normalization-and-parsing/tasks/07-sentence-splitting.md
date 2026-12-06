# 07: Sentence splitting with Kuromoji

**What to build:** Add Lucene's Kuromoji analyzer, with its bundled IPADIC, pinned to the Lucene line the ES 9.4 image uses (D117). `ParsingApi` splits a sentence into words. Auxiliaries and て/た endings merge into the verb or adjective before them, and each word carries its surface, dictionary form and reading (D118). Punctuation and whitespace are left out. The tokenizer is built once and reused.

**Blocked by:** 04

**Covers:** R6.3, R6.4 [splitting]

**Status:** `🟡` in progress (branch `phase/02-normalization-and-parsing-t07`)

- [x] R6.3's criterion holds: 私は学生です → 私 / は / 学生 / です
- [x] 食べました is one word with dictionary form 食べる and a reading
- [x] Punctuation (。、！) gives no word, and an empty sentence gives no words
- [x] The Lucene version added doesn't clash with the Elasticsearch client's dependencies (`./mvnw test` green)
- [x] `ModularityTests` passes, and only `ParsingApi` and its records are public in `parsing`
