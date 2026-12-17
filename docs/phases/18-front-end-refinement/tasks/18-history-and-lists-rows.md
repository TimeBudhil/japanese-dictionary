# 18: History and Lists as rows

**What to build:** The history and lists pages list their entries as rows: no bullets, rule separators, spacing tokens, the query or list name as the main text, quiet metadata (time, entry count) in `--quiet`, the main text turning accent on hover, and Rename and Delete as `.btn-text` on the right (D207). The rename form still works inside a row.

**Blocked by:** None (can start immediately)

**Covers:** R45.1

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t18`)

- [ ] No `li` on either page shows a list marker.
- [ ] Each row has a bottom rule.
- [ ] Rename and Delete are `.btn-text` at the row's right.
- [ ] Metadata is in `--quiet` and the main text turns accent on hover.
- [ ] Renaming and deleting a list still work; axe reports no violations.
