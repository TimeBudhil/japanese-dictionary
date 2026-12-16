# 01: Parsing owns word linking

**What to build:** The word-to-dictionary-entry and furigana linking moves from the sentences module into the parsing module, which now depends on the vocabulary module. The vocabulary API gains a batch exact-match lookup that parsing uses (one call for every distinct dictionary form) and that sentences reuses through parsing (D172, D118). This is a services-only prefactor.

**Blocked by:** None (can start immediately)

**Covers:** [R35.1: the linking part only]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t01`)

- [x] The vocabulary API exact-matches a set of dictionary forms in one call, and each distinct form is looked up once.
- [x] The parsing API returns each word with surface, dictionary form, reading and entry id, in order, with furigana.
- [x] Sentences no longer holds its own linking code and uses parsing; the existing sentence tests pass unchanged.
- [x] The Modulith modularity verification passes.
